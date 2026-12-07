package com.kosoren.training;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.UUID;

// 通知：サーバーの受け取り箱（つつかれた・毎日のリマインド）を15分ごとに見に行って、新しいものを通知する
public class Notifier extends JobService {
    static final String CH = "koso";
    static final int JOB = 1;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(KosoWidget.PREFS, Context.MODE_PRIVATE); }

    static String deviceId(Context c) {
        SharedPreferences p = prefs(c);
        String d = p.getString("device", null);
        if (d == null) { d = "a-" + UUID.randomUUID().toString().replace("-", "").substring(0, 20); p.edit().putString("device", d).apply(); }
        return d;
    }

    static String http(String method, String url, String body) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setRequestMethod(method); c.setConnectTimeout(8000); c.setReadTimeout(10000);
        if (body != null) {
            c.setDoOutput(true); c.setRequestProperty("Content-Type", "application/json");
            try (OutputStream o = c.getOutputStream()) { o.write(body.getBytes("UTF-8")); }
        }
        try (InputStream in = c.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] b = new byte[4096]; int n;
            while ((n = in.read(b)) > 0) out.write(b, 0, n);
            return out.toString("UTF-8");
        } finally { c.disconnect(); }
    }

    static String userUrl(String id) { try { return MainActivity.BASE + "/api/users/" + java.net.URLEncoder.encode(id, "UTF-8"); } catch (Exception e) { return ""; } }

    // 通知をオンにする：この端末をその人の通知先に登録し、見に行く予定を入れる
    static void enable(Context c, String id) {
        prefs(c).edit().putBoolean("notify", true).putLong("since", System.currentTimeMillis()).apply();
        channel(c);
        new Thread(() -> {
            try { http("PUT", userUrl(id) + "/push/app", "{\"device\":\"" + deviceId(c) + "\"}"); } catch (Exception e) { }
        }).start();
        schedule(c);
    }

    static void disable(Context c, String id) {
        prefs(c).edit().putBoolean("notify", false).apply();
        new Thread(() -> {
            try { http("DELETE", userUrl(id) + "/push/app?device=" + deviceId(c), null); } catch (Exception e) { }
        }).start();
        ((JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE)).cancel(JOB);
    }

    static void schedule(Context c) {
        JobInfo job = new JobInfo.Builder(JOB, new ComponentName(c, Notifier.class))
                .setPeriodic(15 * 60 * 1000L)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .build();
        ((JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE)).schedule(job);
    }

    static void channel(Context c) {
        NotificationChannel ch = new NotificationChannel(CH, "コソ練の通知", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("つつかれたとき・毎日のリマインド");
        c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
    }

    // 受け取り箱を見て、新しいものを通知する
    static void check(Context c) {
        SharedPreferences p = prefs(c);
        String id = p.getString("id", null);
        if (!p.getBoolean("notify", false) || id == null) return;
        try {
            JSONObject r = new JSONObject(http("GET", userUrl(id) + "/push/inbox?since=" + p.getLong("since", 0) + "&device=" + deviceId(c), null));
            JSONArray items = r.getJSONArray("items");
            long since = p.getLong("since", 0);
            channel(c);
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            for (int i = 0; i < items.length(); i++) {
                JSONObject x = items.getJSONObject(i);
                since = Math.max(since, x.optLong("at"));
                Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP)
                        .putExtra(MainActivity.EXTRA_PATH, "/?as=" + java.net.URLEncoder.encode(id, "UTF-8"));
                PendingIntent pi = PendingIntent.getActivity(c, 900 + i, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                Notification n = new Notification.Builder(c, CH)
                        .setSmallIcon(R.drawable.ic_notify)
                        .setContentTitle(x.optString("title"))
                        .setContentText(x.optString("body"))
                        .setStyle(new Notification.BigTextStyle().bigText(x.optString("body")))
                        .setContentIntent(pi).setAutoCancel(true).build();
                nm.notify(x.optString("tag", "koso").hashCode() + (int) (x.optLong("at") % 1000), n);
            }
            p.edit().putLong("since", since).apply();
        } catch (Exception e) { }
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        new Thread(() -> {
            check(getApplicationContext());
            KosoWidget.refreshAll(getApplicationContext());
            jobFinished(params, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) { return true; }
}

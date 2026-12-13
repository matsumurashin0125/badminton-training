package com.kosoren.training;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Calendar;

// ホーム画面ウィジェット：連続日数・今週・ライオン・すぐはじめる（3つ）・みんな（つつく）
public class KosoWidget extends AppWidgetProvider {
    static final String PREFS = "koso";
    static final String BASE = "https://badminton-training-698636063892.asia-northeast1.run.app";
    static final int[] LBL = { R.id.lbl0, R.id.lbl1, R.id.lbl2, R.id.lbl3, R.id.lbl4, R.id.lbl5, R.id.lbl6 };
    static final int[] DOT = { R.id.dot0, R.id.dot1, R.id.dot2, R.id.dot3, R.id.dot4, R.id.dot5, R.id.dot6 };
    static final int[] MENU = { R.id.m0, R.id.m1, R.id.m2 };
    static final int[] OROW = { R.id.o0, R.id.o1, R.id.o2 }, ONAME = { R.id.on0, R.id.on1, R.id.on2 },
            OFL = { R.id.of0, R.id.of1, R.id.of2 }, OST = { R.id.os0, R.id.os1, R.id.os2 }, OBTN = { R.id.ob0, R.id.ob1, R.id.ob2 };

    static void refreshAll(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        int[] ids = m.getAppWidgetIds(new ComponentName(ctx, KosoWidget.class));
        if (ids.length == 0) return;
        Intent i = new Intent(ctx, KosoWidget.class).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        ctx.sendBroadcast(i);
    }

    // Android の自動更新は最短30分なので、自分で10分ごとに起こしてもらう（電池にやさしい「だいたい10分」）
    static final String TICK = "com.kosoren.training.TICK";
    static final long EVERY = 10 * 60 * 1000L;
    static void scheduleTick(Context ctx) {
        android.app.AlarmManager am = (android.app.AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        android.app.PendingIntent pi = android.app.PendingIntent.getBroadcast(ctx, 7, new Intent(ctx, KosoWidget.class).setAction(TICK),
                android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE);
        am.setInexactRepeating(android.app.AlarmManager.ELAPSED_REALTIME, android.os.SystemClock.elapsedRealtime() + EVERY, EVERY, pi);
    }

    @Override
    public void onEnabled(Context ctx) { scheduleTick(ctx); }

    @Override
    public void onDisabled(Context ctx) {
        android.app.AlarmManager am = (android.app.AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        am.cancel(android.app.PendingIntent.getBroadcast(ctx, 7, new Intent(ctx, KosoWidget.class).setAction(TICK),
                android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE));
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (TICK.equals(intent.getAction())) { refreshAll(ctx); return; }
        super.onReceive(ctx, intent);
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager m, int[] ids) {
        scheduleTick(ctx);   // 再起動後なども、更新のたびに予約し直す
        final PendingResult pr = goAsync();
        final Context app = ctx.getApplicationContext();
        new Thread(() -> {
            try { for (int id : ids) update(app, m, id); } finally { pr.finish(); }
        }).start();
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager m, int id, Bundle o) { onUpdate(ctx, m, new int[] { id }); }

    // 押したら、そのURLでアプリ（Chrome の中の Web版）を開く
    private static PendingIntent open(Context ctx, String path, int code) {
        Intent i = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(BASE + path))
                .setClass(ctx, com.google.androidbrowserhelper.trusted.LauncherActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(ctx, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static String enc(String s) { try { return java.net.URLEncoder.encode(s, "UTF-8"); } catch (Exception e) { return s; } }

    private static byte[] get(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000); c.setReadTimeout(10000);
        try (InputStream in = c.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] b = new byte[8192]; int n;
            while ((n = in.read(b)) > 0) out.write(b, 0, n);
            return out.toByteArray();
        } finally { c.disconnect(); }
    }

    private static Bitmap bitmap(String url) {
        try { byte[] b = get(url); return BitmapFactory.decodeByteArray(b, 0, b.length); } catch (Exception e) { return null; }
    }

    // まだの日は夕方にかけて炎が小さくなる（アプリと同じ）
    private static float flameScale(boolean done) {
        int h = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        if (done || (h >= 1 && h < 12)) return 1f;
        if (h >= 12) return Math.max(0.6f, 1f - 0.35f * (h - 12) / 10f);
        return 0.6f;
    }

    private static Bitmap shrink(Bitmap b, float sc) {
        if (b == null || sc >= 1f) return b;
        Bitmap out = Bitmap.createBitmap(b.getWidth(), b.getHeight(), Bitmap.Config.ARGB_8888);
        int w = Math.round(b.getWidth() * sc), h = Math.round(b.getHeight() * sc);
        new Canvas(out).drawBitmap(Bitmap.createScaledBitmap(b, w, h, true), (b.getWidth() - w) / 2f, b.getHeight() - h, null);
        return out;
    }

    private static int dotRes(String k) {
        if ("t".equals(k)) return R.drawable.dot_t;
        if ("s".equals(k)) return R.drawable.dot_s;
        if ("r".equals(k)) return R.drawable.dot_r;
        return R.drawable.dot_o;
    }

    static void update(Context ctx, AppWidgetManager m, int wid) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget);
        try { v.setTextViewText(R.id.ver, "v" + ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0).versionName); } catch (Exception e) { }
        String id = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("id", null);
        v.setOnClickPendingIntent(R.id.root, open(ctx, id != null ? "/?as=" + enc(id) : "/", wid * 100));
        // 大きさに合わせて「すぐはじめる」「みんな」を出し分ける
        Bundle opt = m.getAppWidgetOptions(wid);
        int hdp = opt != null ? opt.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 400) : 400;
        boolean showMenus = hdp >= 170, showOthers = hdp >= 260;
        if (id == null) {
            v.setTextViewText(R.id.streak, "コソ練");
            v.setTextViewText(R.id.msg, "ウィジェットを長押し →「設定」でアカウントを選んでください");
            v.setViewVisibility(R.id.mtitle, View.GONE); v.setViewVisibility(R.id.menus, View.GONE);
            v.setViewVisibility(R.id.otitle, View.GONE);
            m.updateAppWidget(wid, v);
            return;
        }
        try {
            JSONObject d = new JSONObject(new String(get(BASE + "/api/widget/" + enc(id)), "UTF-8"));
            JSONObject me = d.getJSONObject("me");
            int st = me.optInt("streak"); boolean done = me.optBoolean("today");
            JSONObject lion = d.optJSONObject("lion");
            boolean mile = lion != null && lion.optBoolean("sign");
            v.setInt(R.id.root, "setBackgroundResource", mile ? R.drawable.bg_mile : done ? R.drawable.bg_done : st > 0 ? R.drawable.bg_pending : R.drawable.bg_rest);
            v.setTextViewText(R.id.streak, st + "日");
            v.setTextColor(R.id.streak, done ? 0xffffd43b : 0xffffffff);
            v.setTextViewText(R.id.msg, done ? (mile ? st + "日達成！すごい！" : "今日もナイス！") : st > 0 ? "今日やれば " + (st + 1) + "日！" : "今日から始めよう");
            JSONArray week = me.getJSONArray("week");
            String todayKind = "o";
            for (int i = 0; i < 7 && i < week.length(); i++) {
                JSONObject x = week.getJSONObject(i);
                v.setTextViewText(LBL[i], x.optString("d"));
                boolean xd = x.optBoolean("done"), xf = x.optBoolean("filled");
                String k = x.isNull("kind") ? null : x.optString("kind");
                if (i == 6 && xd && k != null) todayKind = k;
                v.setInt(DOT[i], "setBackgroundResource", xd ? dotRes(k) : xf ? R.drawable.dot_fill : i == 6 ? R.drawable.dot_today : R.drawable.dot_none);
                v.setTextViewText(DOT[i], xd ? "✓" : xf ? "↺" : "");
                v.setTextColor(DOT[i], xf ? 0xffff4b4b : 0xffffffff);
            }
            Bitmap fl = bitmap(BASE + "/flame/" + (done ? todayKind : "o") + ".png");
            if (fl != null) v.setImageViewBitmap(R.id.flame, shrink(fl, flameScale(done)));
            if (lion != null) { Bitmap lb = bitmap(BASE + "/" + lion.optString("src")); if (lb != null) v.setImageViewBitmap(R.id.lion, lb); }
            // すぐはじめる：押したらそのメニューを開始
            JSONArray menus = d.optJSONArray("menus");
            int nm = menus == null ? 0 : Math.min(3, menus.length());
            v.setViewVisibility(R.id.mtitle, showMenus && nm > 0 ? View.VISIBLE : View.GONE);
            v.setViewVisibility(R.id.menus, showMenus && nm > 0 ? View.VISIBLE : View.GONE);
            for (int i = 0; i < 3; i++) {
                if (i < nm) {
                    JSONObject mm = menus.getJSONObject(i);
                    v.setViewVisibility(MENU[i], View.VISIBLE);
                    String cat = mm.optString("cat", "mix");
                    String emo = "core".equals(cat) ? "🧘" : "foot".equals(cat) ? "🏸" : "stretch".equals(cat) ? "🤸" : "🔥";
                    v.setTextViewText(MENU[i], emo + (mm.optBoolean("video") ? "📺" : "") + " " + mm.optString("name").replace("（OGATORE）", "").replace("(OGATORE)", ""));
                    v.setOnClickPendingIntent(MENU[i], open(ctx, "/?as=" + enc(id) + "&start=" + enc(mm.optString("id")), wid * 100 + 10 + i));
                } else v.setViewVisibility(MENU[i], View.INVISIBLE);
            }
            // みんな：まだの人は「👉 つつく」
            JSONArray others = d.optJSONArray("others");
            int no = others == null ? 0 : Math.min(3, others.length());
            v.setViewVisibility(R.id.otitle, showOthers && no > 0 ? View.VISIBLE : View.GONE);
            Bitmap flo = bitmap(BASE + "/flame/o.png");
            for (int i = 0; i < 3; i++) {
                if (!showOthers || i >= no) { v.setViewVisibility(OROW[i], View.GONE); continue; }
                JSONObject o = others.getJSONObject(i);
                boolean od = o.optBoolean("today");
                v.setViewVisibility(OROW[i], View.VISIBLE);
                v.setTextViewText(ONAME[i], o.optString("name"));
                v.setTextViewText(OST[i], String.valueOf(o.optInt("streak")));
                Bitmap of = od ? bitmap(BASE + "/flame/" + (o.isNull("kind") ? "o" : o.optString("kind")) + ".png") : flo;
                if (of != null) v.setImageViewBitmap(OFL[i], shrink(of, flameScale(od)));
                if (od) {
                    v.setTextViewText(OBTN[i], "❤️");   // できた人へ：押すとアプリが開いて、ほめるメッセージを送る
                    v.setTextColor(OBTN[i], 0xffff4b6e);
                    v.setInt(OBTN[i], "setBackgroundResource", R.drawable.pill_white);
                    v.setOnClickPendingIntent(OBTN[i], open(ctx, "/?as=" + enc(id) + "&praise=" + enc(o.optString("id")), wid * 100 + 30 + i));
                } else {
                    v.setTextViewText(OBTN[i], "👉 つつく");
                    v.setTextColor(OBTN[i], 0xff7b4bc2);
                    v.setInt(OBTN[i], "setBackgroundResource", R.drawable.pill_white);
                    v.setOnClickPendingIntent(OBTN[i], open(ctx, "/?as=" + enc(id) + "&nudge=" + enc(o.optString("id")), wid * 100 + 20 + i));
                }
            }
        } catch (Exception e) {
            v.setTextViewText(R.id.msg, "読み込めませんでした（タップで開く）");
        }
        m.updateAppWidget(wid, v);
    }
}

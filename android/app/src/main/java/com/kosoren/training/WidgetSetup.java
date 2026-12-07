package com.kosoren.training;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.ArrayAdapter;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;

// ウィジェットを置くとき（と長押し→設定のとき）に、どのアカウントを表示するか選ぶ
public class WidgetSetup extends Activity {
    private int wid = AppWidgetManager.INVALID_APPWIDGET_ID;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        setResult(RESULT_CANCELED);
        Bundle ex = getIntent().getExtras();
        if (ex != null) wid = ex.getInt(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        if (wid == AppWidgetManager.INVALID_APPWIDGET_ID) { finish(); return; }

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        int pad = (int) (16 * getResources().getDisplayMetrics().density);
        root.setPadding(pad, pad, pad, pad);
        TextView title = new TextView(this);
        title.setText("どのアカウントを表示しますか？");
        title.setTextSize(18); title.setPadding(0, 0, 0, pad);
        TextView status = new TextView(this);
        status.setText("読み込み中…"); status.setGravity(Gravity.CENTER);
        ListView list = new ListView(this);
        root.addView(title); root.addView(status);
        root.addView(list, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1));
        setContentView(root);

        final List<String> ids = new ArrayList<>(), names = new ArrayList<>();
        new Thread(() -> {
            String err = null;
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(KosoWidget.BASE + "/api/users").openConnection();
                c.setConnectTimeout(8000); c.setReadTimeout(10000);
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                try (InputStream in = c.getInputStream()) { byte[] buf = new byte[8192]; int n; while ((n = in.read(buf)) > 0) out.write(buf, 0, n); }
                JSONArray us = new JSONObject(out.toString("UTF-8")).getJSONArray("users");
                for (int i = 0; i < us.length(); i++) { JSONObject u = us.getJSONObject(i); ids.add(u.getString("id")); names.add(u.optString("name") + "（@" + u.getString("id") + "）"); }
            } catch (Exception e) { err = "読み込めませんでした。通信を確認してもう一度開いてください"; }
            final String fe = err;
            runOnUiThread(() -> {
                status.setText(fe != null ? fe : "");
                list.setAdapter(new ArrayAdapter<>(this, android.R.layout.simple_list_item_1, names));
            });
        }).start();

        list.setOnItemClickListener((parent, view, pos, id) -> {
            getSharedPreferences(KosoWidget.PREFS, Context.MODE_PRIVATE).edit().putString("id", ids.get(pos)).apply();
            AppWidgetManager m = AppWidgetManager.getInstance(this);
            new Thread(() -> KosoWidget.update(getApplicationContext(), m, wid)).start();
            setResult(RESULT_OK, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, wid));
            finish();
        });
    }
}

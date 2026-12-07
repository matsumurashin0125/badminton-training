package com.kosoren.training;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

// アプリ本体：Web版のコソ練をそのまま表示する。ウィジェットからは開く場所（?start= など）を受け取る
public class MainActivity extends Activity {
    static final String BASE = "https://badminton-training-698636063892.asia-northeast1.run.app";
    static final String EXTRA_PATH = "path";
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);   // ウィジェットから開いてもすぐ声が出るように
        s.setUserAgentString(s.getUserAgentString() + " KosoRenAndroid/1");
        web.addJavascriptInterface(new Bridge(this), "KosoAndroid");
        if (Notifier.prefs(this).getBoolean("notify", false)) Notifier.schedule(this);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (u.toString().startsWith(BASE)) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }
        });
        setContentView(web);
        if (state != null) web.restoreState(state); else web.loadUrl(urlFor(getIntent()));
    }

    private String urlFor(Intent i) {
        String p = i != null ? i.getStringExtra(EXTRA_PATH) : null;
        return BASE + (p != null ? p : "/");
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (i.getStringExtra(EXTRA_PATH) != null) web.loadUrl(urlFor(i));
    }

    @Override
    protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override
    public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    @Override
    protected void onStop() { super.onStop(); KosoWidget.refreshAll(this); }   // アプリを閉じたらウィジェットを最新に

    // Web版から呼ばれる：いま使っているアカウントを覚えて、ウィジェットを更新する
    static class Bridge {
        private final Context ctx;
        private final Activity act;
        Bridge(Activity a) { act = a; ctx = a.getApplicationContext(); }

        @JavascriptInterface
        public String deviceId() { return Notifier.deviceId(ctx); }

        // 通知をオンにする（Android 13以降は許可を聞く）
        @JavascriptInterface
        public void enableNotifications(String id) {
            if (android.os.Build.VERSION.SDK_INT >= 33) act.runOnUiThread(() -> act.requestPermissions(new String[] { "android.permission.POST_NOTIFICATIONS" }, 1));
            Notifier.enable(ctx, id);
        }

        @JavascriptInterface
        public void disableNotifications(String id) { Notifier.disable(ctx, id); }

        @JavascriptInterface
        public void setAccount(String id) {
            SharedPreferences p = ctx.getSharedPreferences(KosoWidget.PREFS, Context.MODE_PRIVATE);
            if (id != null && !p.contains("notify")) {   // 初めてのときは通知をオンにしておく
                p.edit().putString("id", id).apply();
                enableNotifications(id);
                KosoWidget.refreshAll(ctx);
                return;
            }
            if (id != null && !id.equals(p.getString("id", null))) {
                String old = p.getString("id", null);
                p.edit().putString("id", id).apply();
                KosoWidget.refreshAll(ctx);
                if (p.getBoolean("notify", false)) {   // 通知はいまのアカウント宛てに付け替える
                    if (old != null) Notifier.disable(ctx, old);
                    Notifier.enable(ctx, id);
                }
            }
        }

        @JavascriptInterface
        public void refreshWidget() { KosoWidget.refreshAll(ctx); }
    }
}

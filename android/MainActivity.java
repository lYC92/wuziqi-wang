package com.wuziqiwang.offline;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import java.io.*;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
    private WebView board;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        frame.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                        insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
                return insets.consumeSystemWindowInsets();
            }
        });
        board = new WebView(this);
        frame.addView(board);
        setContentView(frame);

        WebSettings web = board.getSettings();
        web.setJavaScriptEnabled(true);
        web.setDomStorageEnabled(true);
        web.setAllowFileAccess(false);
        web.setAllowContentAccess(false);
        web.setBlockNetworkLoads(true);
        board.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return true;
            }
        });
        try (InputStream in = getAssets().open("index.html");
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
            // Stable app-local origin for storage and inline workers. No URL is fetched.
            board.loadDataWithBaseURL("https://wuziqi-wang.invalid/",
                    out.toString(StandardCharsets.UTF_8.name()), "text/html", "UTF-8", null);
        } catch (IOException e) {
            throw new IllegalStateException("Missing offline board", e);
        }
    }

    @Override public void onBackPressed() {
        board.evaluateJavascript("!!(window.wangBack && window.wangBack())",
            new ValueCallback<String>() {
                @Override public void onReceiveValue(String handled) {
                    if (!"true".equals(handled)) moveTaskToBack(true);
                }
            });
    }

    @Override protected void onDestroy() {
        if (board != null) board.destroy();
        super.onDestroy();
    }
}

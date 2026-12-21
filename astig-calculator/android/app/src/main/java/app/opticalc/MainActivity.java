package app.opticalc;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.util.Locale;

/**
 * Оболочка для офлайн-интерфейса из assets (web/). Вся логика расчёта — в calc.js.
 */
public class MainActivity extends Activity {

    private static final String START_URL = "file:///android_asset/index.html";
    private static final String ASSET_PREFIX = "file:///android_asset/";

    private WebView webView;
    private FrameLayout root;
    private float insetTopCss = 0f;
    private float insetBottomCss = 0f;
    private int rendererLosses = 0;
    private long lastRendererLossAt = 0L;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.surface));

        webView = buildWebView();
        root.addView(webView, matchParent());
        setContentView(root);

        setupSystemBars();

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        }
        if (webView.getUrl() == null) {
            webView.loadUrl(START_URL);
        }
    }

    private static FrameLayout.LayoutParams matchParent() {
        return new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private WebView buildWebView() {
        WebView wv = new WebView(this);
        wv.setBackgroundColor(getColor(R.color.surface));
        wv.setOverScrollMode(View.OVER_SCROLL_NEVER);
        wv.setVerticalScrollBarEnabled(false);

        WebSettings s = wv.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);           // только для file:///android_asset
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setGeolocationEnabled(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100);                   // типографика задаётся в CSS
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);

        wv.addJavascriptInterface(new Bridge(), "AndroidBridge");
        wv.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUrl(request.getUrl());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                pushInsets();
            }

            /**
             * Система может убить процесс отрисовки WebView (например, при нехватке памяти).
             * Без этого обработчика вместе с ним падает всё приложение. Пересоздаём WebView;
             * введённые значения сохранены в localStorage и вернутся.
             */
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                long now = SystemClock.elapsedRealtime();
                if (now - lastRendererLossAt < 10_000) {
                    rendererLosses++;
                } else {
                    rendererLosses = 1;
                }
                lastRendererLossAt = now;
                if (view != webView) return true; // уже заменён
                root.removeView(view);
                view.destroy();
                if (rendererLosses > 3) {
                    webView = null;
                    finish();                       // не уходим в бесконечный цикл перезапусков
                    return true;
                }
                webView = buildWebView();
                root.addView(webView, matchParent());
                webView.loadUrl(START_URL);
                return true;
            }
        });
        return wv;
    }

    /** Внутри приложения разрешены только локальные страницы; ссылки наружу — в браузер. */
    private boolean handleUrl(Uri uri) {
        String url = uri.toString();
        if (url.startsWith(ASSET_PREFIX)) return false;
        String scheme = uri.getScheme();
        if ("http".equals(scheme) || "https".equals(scheme) || "mailto".equals(scheme) || "tel".equals(scheme)) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (Exception ignored) {
                // нет подходящего приложения — просто не переходим
            }
        }
        return true;
    }

    private boolean isNightMode() {
        int mode = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return mode == Configuration.UI_MODE_NIGHT_YES;
    }

    @SuppressWarnings("deprecation")
    private void setupSystemBars() {
        Window w = getWindow();
        boolean night = isNightMode();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            // Edge-to-edge: шапка и нижняя панель уходят под системные бары, отступы — через CSS.
            w.setDecorFitsSystemWindows(false);
            w.setStatusBarColor(Color.TRANSPARENT);
            w.setNavigationBarColor(Color.TRANSPARENT);
            w.setNavigationBarContrastEnforced(false);
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                int lightNav = night ? 0 : WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                // Шапка всегда тёмная — значки статус-бара светлые.
                c.setSystemBarsAppearance(lightNav,
                        WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
            }
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                float d = getResources().getDisplayMetrics().density;
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                android.graphics.Insets ime = insets.getInsets(WindowInsets.Type.ime());
                boolean imeVisible = insets.isVisible(WindowInsets.Type.ime());
                v.setPadding(bars.left, 0, bars.right, imeVisible ? ime.bottom : 0);
                insetTopCss = bars.top / d;
                insetBottomCss = imeVisible ? 0f : bars.bottom / d;
                pushInsets();
                return WindowInsets.CONSUMED;
            });
        } else {
            // Android 7–10: обычные системные бары в цветах интерфейса.
            w.setStatusBarColor(getColor(R.color.appbar));
            w.setNavigationBarColor(getColor(R.color.card));
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !night) {
                View decor = w.getDecorView();
                decor.setSystemUiVisibility(decor.getSystemUiVisibility() | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            }
        }
    }

    private void pushInsets() {
        if (webView == null) return;
        String js = String.format(Locale.US,
                "document.documentElement.style.setProperty('--inset-top','%.1fpx');"
                        + "document.documentElement.style.setProperty('--inset-bottom','%.1fpx');",
                insetTopCss, insetBottomCss);
        webView.evaluateJavascript(js, null);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (webView == null) {
            finish();
            return;
        }
        webView.evaluateJavascript(
                "(window.OptiCalcApp && window.OptiCalcApp.onBack()) ? 'handled' : 'exit'",
                value -> {
                    if (value == null || !value.contains("handled")) {
                        finish();
                    }
                });
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidBridge");
            root.removeView(webView);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    /** Мост для JS: буфер обмена, «Поделиться», версия. */
    final class Bridge {
        @JavascriptInterface
        public void copy(String text) {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null && text != null) {
                cm.setPrimaryClip(ClipData.newPlainText(getString(R.string.app_name), text));
            }
        }

        @JavascriptInterface
        public void share(String text) {
            if (text == null) return;
            runOnUiThread(() -> {
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("text/plain");
                send.putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(send, getString(R.string.share_title)));
            });
        }

        @JavascriptInterface
        public String version() {
            return BuildConfig.VERSION_NAME;
        }
    }
}

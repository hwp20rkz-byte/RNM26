package com.rnm26.openjarvis;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import androidx.webkit.ScriptHandler;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONObject;

import java.util.Arrays;
import java.util.Collections;

/**
 * Hosts the OpenJarvis web UI (bundled in the APK) and points it at the user's
 * OpenJarvis server. The page is served as http://tauri.localhost — the origin
 * the OpenJarvis server already allows for its Tauri Android/Windows clients —
 * so no CORS change is needed on the server.
 */
public class MainActivity extends Activity {

    static final String HOST = "tauri.localhost";
    static final String ORIGIN = "http://" + HOST;

    private static final int REQ_FILE = 1;
    private static final int REQ_MIC = 2;

    private WebView web;
    private WebViewAssetLoader assetLoader;
    private ScriptHandler settingsScript;
    private int loadedVersion = -1;
    private boolean fallbackInjected;

    private ValueCallback<Uri[]> fileCallback;
    private PermissionRequest pendingPermission;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (!Prefs.isConfigured(this)) {
            startActivity(new Intent(this, SetupActivity.class));
            finish();
            return;
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.bg));
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.bg));
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        EdgeToEdge.pad(root);

        assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .setHttpAllowed(true)
                .addPathHandler("/", new SpaAssetHandler(getAssets()))
                .build();

        configureWebView();
        registerBack();
        connect();
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Returned from the settings screen with a new server or key.
        if (web != null && loadedVersion != -1 && loadedVersion != Prefs.version(this)) {
            connect();
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void configureWebView() {
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setUserAgentString(s.getUserAgentString() + " OpenJarvisMobile/1.0");
        WebView.setWebContentsDebuggingEnabled(
                (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (HOST.equals(uri.getHost())) return false;
                // Links in answers, OAuth pages etc. open in the normal browser.
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (ActivityNotFoundException ignored) {
                    // nothing can open it
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                // Old WebView without document-start scripts: write settings, reload once.
                if (settingsScript == null && !fallbackInjected
                        && url != null && url.startsWith(ORIGIN)) {
                    fallbackInjected = true;
                    view.evaluateJavascript(settingsJs(), v -> view.reload());
                }
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent intent = params.createIntent();
                if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                    intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                }
                try {
                    startActivityForResult(intent, REQ_FILE);
                    return true;
                } catch (ActivityNotFoundException e) {
                    fileCallback = null;
                    return false;
                }
            }

            @Override
            public void onPermissionRequest(PermissionRequest request) {
                boolean ours = HOST.equals(request.getOrigin().getHost());
                boolean wantsMic = Arrays.asList(request.getResources())
                        .contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE);
                if (!ours || !wantsMic) {
                    request.deny();
                    return;
                }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                        == PackageManager.PERMISSION_GRANTED) {
                    request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                } else {
                    if (pendingPermission != null) pendingPermission.deny();
                    pendingPermission = request;
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
                }
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest request) {
                if (request == pendingPermission) pendingPermission = null;
            }
        });
    }

    /** Checks the server, then (re)loads the UI with the current settings. */
    private void connect() {
        final int version = Prefs.version(this);
        final String url = Prefs.url(this);
        final String key = Prefs.apiKey(this);
        ServerCheck.run(url, key, (result, code, detail) -> {
            if (isFinishing() || isDestroyed()) return;
            if (result == ServerCheck.OK) {
                load(version);
            } else if (result == ServerCheck.AUTH_FAILED) {
                new AlertDialog.Builder(this)
                        .setTitle(R.string.unreachable_title)
                        .setMessage(getString(R.string.status_auth_fail, code))
                        .setPositiveButton(R.string.btn_settings, (d, w) -> openSettings())
                        .setNegativeButton(R.string.btn_open_anyway, (d, w) -> load(version))
                        .setCancelable(false)
                        .show();
            } else {
                new AlertDialog.Builder(this)
                        .setTitle(R.string.unreachable_title)
                        .setMessage(getString(R.string.unreachable_msg, url) + "\n\n" + detail)
                        .setPositiveButton(R.string.btn_retry, (d, w) -> connect())
                        .setNeutralButton(R.string.btn_settings, (d, w) -> openSettings())
                        .setNegativeButton(R.string.btn_open_anyway, (d, w) -> load(version))
                        .setCancelable(false)
                        .show();
            }
        });
    }

    private void load(int version) {
        if (settingsScript != null) {
            settingsScript.remove();
            settingsScript = null;
        }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            // Runs before the app's own scripts on every page load.
            settingsScript = WebViewCompat.addDocumentStartJavaScript(
                    web, settingsJs(), Collections.singleton(ORIGIN));
        }
        fallbackInjected = false;
        loadedVersion = version;
        web.loadUrl(ORIGIN + "/");
    }

    /** Writes apiUrl/apiKey into the web UI's own settings blob (localStorage "openjarvis-settings"). */
    private String settingsJs() {
        String url = JSONObject.quote(Prefs.url(this));
        String key = JSONObject.quote(Prefs.apiKey(this));
        return "(function(){try{var k='openjarvis-settings',s={};"
                + "try{s=JSON.parse(localStorage.getItem(k)||'{}')||{};}catch(e){s={};}"
                + "s.apiUrl=" + url + ";var key=" + key + ";"
                + "if(key){s.apiKey=key;}else{delete s.apiKey;}"
                + "localStorage.setItem(k,JSON.stringify(s));"
                + "window.__OPENJARVIS_MOBILE__=true;}catch(e){}})();";
    }

    private void openSettings() {
        startActivity(new Intent(this, SetupActivity.class));
    }

    private void registerBack() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
    }

    private void handleBack() {
        if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            moveTaskToBack(true);
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        handleBack();
    }

    @SuppressWarnings("deprecation")
    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQ_FILE || fileCallback == null) return;
        Uri[] result = null;
        if (resultCode == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                int n = data.getClipData().getItemCount();
                result = new Uri[n];
                for (int i = 0; i < n; i++) result[i] = data.getClipData().getItemAt(i).getUri();
            } else {
                result = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            }
        }
        fileCallback.onReceiveValue(result);
        fileCallback = null;
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != REQ_MIC || pendingPermission == null) return;
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            pendingPermission.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        } else {
            pendingPermission.deny();
            Toast.makeText(this, R.string.mic_denied, Toast.LENGTH_LONG).show();
        }
        pendingPermission = null;
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (web != null) web.saveState(outState);
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}

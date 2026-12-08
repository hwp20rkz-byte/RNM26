package com.rnm26.openjarvis;

import android.content.res.AssetManager;
import android.webkit.WebResourceResponse;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.webkit.WebViewAssetLoader;

import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.Locale;

/**
 * Serves the bundled OpenJarvis web UI from assets/www. Unknown routes without a
 * file extension fall back to index.html so client-side routes survive a reload.
 */
final class SpaAssetHandler implements WebViewAssetLoader.PathHandler {
    private static final String ROOT = "www/";
    private final AssetManager assets;

    SpaAssetHandler(AssetManager assets) {
        this.assets = assets;
    }

    @Nullable
    @Override
    public WebResourceResponse handle(@NonNull String path) {
        String p = path;
        int q = p.indexOf('?');
        if (q >= 0) p = p.substring(0, q);
        if (p.contains("..")) return null;
        if (p.isEmpty() || p.endsWith("/")) p = p + "index.html";

        InputStream in = open(p);
        if (in == null) {
            String last = p.substring(p.lastIndexOf('/') + 1);
            if (last.contains(".")) return null; // real missing file -> 404
            p = "index.html";
            in = open(p);
            if (in == null) return null;
        }
        WebResourceResponse r = new WebResourceResponse(mime(p), charset(p), in);
        r.setResponseHeaders(Collections.singletonMap("Cache-Control", "no-cache"));
        return r;
    }

    @Nullable
    private InputStream open(String p) {
        try {
            return assets.open(ROOT + p);
        } catch (IOException e) {
            return null;
        }
    }

    private static String ext(String p) {
        int dot = p.lastIndexOf('.');
        return dot < 0 ? "" : p.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    static String mime(String p) {
        switch (ext(p)) {
            case "html": return "text/html";
            case "js":
            case "mjs": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "webmanifest": return "application/manifest+json";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "jpg":
            case "jpeg": return "image/jpeg";
            case "webp": return "image/webp";
            case "ico": return "image/x-icon";
            case "woff2": return "font/woff2";
            case "woff": return "font/woff";
            case "ttf": return "font/ttf";
            case "wasm": return "application/wasm";
            case "mp3": return "audio/mpeg";
            case "wav": return "audio/wav";
            default: return "application/octet-stream";
        }
    }

    @Nullable
    private static String charset(String p) {
        switch (ext(p)) {
            case "html":
            case "js":
            case "mjs":
            case "css":
            case "json":
            case "webmanifest":
            case "svg":
                return "utf-8";
            default:
                return null;
        }
    }
}

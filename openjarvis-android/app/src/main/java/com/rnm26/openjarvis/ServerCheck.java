package com.rnm26.openjarvis;

import android.os.Handler;
import android.os.Looper;

import java.net.HttpURLConnection;
import java.net.URL;

/** Off-main-thread probe: is the OpenJarvis server reachable, and does the key work? */
final class ServerCheck {

    static final int OK = 0;
    static final int AUTH_FAILED = 1;
    static final int UNREACHABLE = 2;

    interface Callback {
        void onResult(int status, int httpCode, String detail);
    }

    private ServerCheck() {}

    static void run(String baseUrl, String apiKey, Callback cb) {
        Handler main = new Handler(Looper.getMainLooper());
        new Thread(() -> {
            int status;
            int code = -1;
            String detail = "";
            try {
                // /health is open; /v1/models needs the key when the server has one.
                code = get(baseUrl + "/health", null);
                if (code <= 0 || code >= 500) {
                    status = UNREACHABLE;
                    detail = "HTTP " + code;
                } else {
                    code = get(baseUrl + "/v1/models", apiKey);
                    status = (code == 401 || code == 403) ? AUTH_FAILED : OK;
                }
            } catch (Exception e) {
                status = UNREACHABLE;
                detail = e.getClass().getSimpleName()
                        + (e.getMessage() != null ? ": " + e.getMessage() : "");
            }
            final int s = status;
            final int c = code;
            final String d = detail;
            main.post(() -> cb.onResult(s, c, d));
        }, "server-check").start();
    }

    private static int get(String url, String apiKey) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(url).openConnection();
        try {
            conn.setConnectTimeout(4000);
            conn.setReadTimeout(6000);
            conn.setInstanceFollowRedirects(true);
            if (apiKey != null && !apiKey.isEmpty()) {
                conn.setRequestProperty("Authorization", "Bearer " + apiKey);
            }
            return conn.getResponseCode();
        } finally {
            conn.disconnect();
        }
    }
}

package com.rnm26.openjarvis;

import android.content.Context;
import android.content.SharedPreferences;

/** Server address and API key chosen on the setup screen. */
final class Prefs {
    private static final String FILE = "server";
    private static final String KEY_URL = "url";
    private static final String KEY_API = "api_key";
    private static final String KEY_VERSION = "version";

    private Prefs() {}

    private static SharedPreferences sp(Context c) {
        return c.getSharedPreferences(FILE, Context.MODE_PRIVATE);
    }

    static String url(Context c) {
        return sp(c).getString(KEY_URL, "");
    }

    static String apiKey(Context c) {
        return sp(c).getString(KEY_API, "");
    }

    /** Bumped on every save so an open WebView knows it must reload. */
    static int version(Context c) {
        return sp(c).getInt(KEY_VERSION, 0);
    }

    static boolean isConfigured(Context c) {
        return !url(c).isEmpty();
    }

    static void save(Context c, String url, String apiKey) {
        sp(c).edit()
                .putString(KEY_URL, url)
                .putString(KEY_API, apiKey)
                .putInt(KEY_VERSION, version(c) + 1)
                .apply();
    }

    /**
     * "192.168.1.10:8000" -> "http://192.168.1.10:8000"; strips trailing slashes.
     * Returns "" for blank input.
     */
    static String normalizeUrl(String raw) {
        String s = raw == null ? "" : raw.trim();
        if (s.isEmpty()) return "";
        if (!s.matches("(?i)^https?://.*")) s = "http://" + s;
        while (s.endsWith("/")) s = s.substring(0, s.length() - 1);
        return s;
    }
}

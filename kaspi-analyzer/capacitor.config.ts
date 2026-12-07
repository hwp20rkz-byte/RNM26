import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "kz.analyzer.kaspisales",
  appName: "Kaspi Анализатор",
  webDir: "dist",
  android: { allowMixedContent: false },
  plugins: {
    // Нативный HTTP для запросов к kaspi.kz (без CORS WebView)
    CapacitorHttp: { enabled: true },
  },
};

export default config;

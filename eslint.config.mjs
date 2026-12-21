import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Separate app (Vite/React, own eslint setup if any) sharing this repo.
    "hoa-yard-service/**",
    "lstk-business-plan/**",
    "lstk-configurator/**",
    "screenprint/**",
    // Android-калькулятор (WebView + обычный JS), свой набор тестов.
    "astig-calculator/**",
  ]),
]);

export default eslintConfig;

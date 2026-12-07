/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "./",
  build: { outDir: "dist", target: "es2020", sourcemap: false },
  test: { environment: "node", include: ["tests/**/*.test.ts"], globals: true },
});

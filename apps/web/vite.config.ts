import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const API_URL = "http://localhost:3100";

export default defineConfig({
  plugins: [tanstackRouter({ target: "react", autoCodeSplitting: true }), react(), tailwindcss()],
  publicDir: "../../public",
  server: {
    port: 5180,
    // fail instead of silently moving to another port when this one is taken
    strictPort: true,
    proxy: {
      "/api": API_URL,
      "/health": API_URL,
    },
  },
  test: {
    name: "web",
    environment: "jsdom",
    setupFiles: "src/testing/setup.ts",
    testTimeout: 20_000,
    maxWorkers: "50%",
  },
});

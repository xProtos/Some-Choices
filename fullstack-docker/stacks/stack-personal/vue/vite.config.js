import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    host: true,
    port: 5173,
    // In dev, proxy API calls to the backends so the browser hits one origin.
    proxy: {
      "/api/node": { target: "http://localhost:4000", changeOrigin: true, rewrite: (p) => p.replace(/^\/api\/node/, "") },
      "/api/php": { target: "http://localhost:8080", changeOrigin: true, rewrite: (p) => p.replace(/^\/api\/php/, "") },
    },
  },
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});

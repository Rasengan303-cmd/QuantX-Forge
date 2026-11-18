import { defineConfig } from "astro/config";
import node from "@astrojs/node";

const backendTarget = process.env.API_INTERNAL_URL || "http://127.0.0.1:8787";

export default defineConfig({
  output: "server",
  adapter: node({ mode: "standalone" }),
  server: {
    host: true,
    port: 4321,
  },
  vite: {
    server: {
      proxy: {
        "/api": {
          target: backendTarget,
          changeOrigin: true,
        },
        "/cdn": {
          target: backendTarget,
          changeOrigin: true,
        },
      },
    },
  },
});


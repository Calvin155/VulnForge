import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Build to ../web/dist (served by the Node server). Dev server proxies /api to the server.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": "http://localhost:7878" } },
  build: { outDir: "dist", emptyOutDir: true },
});

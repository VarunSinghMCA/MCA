import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Local dev only: forward /api to the backend running on your machine
    proxy: { "/api": "http://localhost:4000" },
  },
});

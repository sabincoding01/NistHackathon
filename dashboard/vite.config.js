import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    include: ["leaflet", "react-leaflet"],
  },
  server: {
    proxy: {
      "/rapid-stack--backend/api": {
        target: "http://localhost",
        changeOrigin: true,
        rewrite: (path) => path,
      },
    },
  },
});

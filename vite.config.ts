 import { defineConfig } from "vite";
 import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: process.env.ELECTRON === "true" ? "./" : "/",
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
   plugins: [
     tailwindcss(),
     react(),
    mode === "development" && componentTagger(),
    process.env.ELECTRON !== "true" && VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "logo-seu-genio.png"],
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallbackDenylist: [/^\/~oauth/],
        globPatterns: ["**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp,woff,woff2}"],
      },
      manifest: {
        name: "Seu Gênio - Sistema de Delivery",
        short_name: "Seu Gênio",
        description: "Sistema completo para delivery e gestão de pedidos",
        theme_color: "#16a34a",
        background_color: "#ffffff",
        display: "standalone",
        orientation: "portrait",
        scope: "/",
        start_url: "/",
        icons: [
          {
            src: "/logo-seu-genio.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/logo-seu-genio.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "/logo-seu-genio.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "react": path.resolve(__dirname, "./node_modules/react"),
      "react-dom": path.resolve(__dirname, "./node_modules/react-dom"),
    },
  },
}));

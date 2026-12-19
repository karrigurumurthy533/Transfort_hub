import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  cacheDir: "node_modules/.vite-ui",
  plugins: [tailwindcss()],
  publicDir: "../WebApp/public",
  resolve: {
    dedupe: ["react", "react-dom", "react-redux", "react-router-dom"],
  },
  server: {
    fs: { allow: [".."] },
  },
});


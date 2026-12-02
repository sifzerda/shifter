// vite.config.js

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],

  base: "./",

  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
  },

  optimizeDeps: {
    include: [
      "./shared/documentFormats.cjs",
    ],
  },

  build: {
    commonjsOptions: {
      include: [
        /node_modules/,
        /shared/,
      ],
    },
  },
});
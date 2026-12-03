import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { workerSource } from "./src/offline.js";

// Relative URLs let the same build run at / and GitHub Pages' /repository/.
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    {
      name: "garden-offline",
      generateBundle(_, bundle) {
        const files = [
          "index.html",
          "icon.svg",
          "manifest.webmanifest",
          ...Object.keys(bundle).filter(
            (p) =>
              !p.endsWith(".map") && !/(models-|transformers|ort-)/.test(p),
          ),
        ];
        const version = Date.now().toString(36);
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source: workerSource(files, version),
        });
      },
    },
  ],
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks: { three: ["three"], react: ["react", "react-dom"] },
      },
    },
  },
});

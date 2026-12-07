import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { workerSource } from "./src/offline.js";

// Relative URLs let the same build run at / and GitHub Pages' /repository/.
export default defineConfig(({mode})=>({
  define: {"import.meta.env.LUMARI_PUBLIC_HOME": JSON.stringify(mode==='pages')},
  base: "./",
  cacheDir: process.env.LUMARI_VITE_CACHE||"node_modules/.vite-lumari",
  optimizeDeps: {include:['@huggingface/transformers']},
  plugins: [
    react(),
    {
      name: "garden-offline",
      generateBundle(_, bundle) {
        const files = [...new Set([
          "index.html",
          "model-runtime.html",
          "icon.svg",
          "manifest.webmanifest",
          ...["ascendant-arc-neutral.svg","chart-neutral.svg","chart-compact-neutral.svg","chart-saved-neutral.svg","app-icon-180.png","app-icon-192.png","app-icon-512.png"].map(name=>"branding/"+name),
          ...Object.keys(bundle).filter(
            (p) =>
              !p.endsWith(".map") && !/ort-/.test(p),
          ),
        ])];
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
      input: {main:'index.html',models:'model-runtime.html'},
      output: {
        manualChunks: { three: ["three"], react: ["react", "react-dom"] },
      },
    },
  },
}));

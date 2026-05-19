import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import path from 'path';

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    },
  },
  optimizeDeps: {
    // PGlite and @huggingface/transformers manage their own WASM — serve as-is
    // Tesseract must be pre-bundled (CJS src/index.js → ESM via esbuild)
    exclude: ['@electric-sql/pglite'],
    include: ['tesseract.js'],
  },
  worker: { format: 'es' },
  build: {
    target: 'esnext',
    // viteSingleFile inlines all assets — no manualChunks needed
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});

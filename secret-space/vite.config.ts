import { defineConfig } from 'vite';

// Source lives in secret-space/, the built site is written to ../secret/ which Jekyll serves as-is at /secret/.
export default defineConfig({
  base: '/secret/',
  // Photos are not build output: they stay in secret-space/public/photos (served by GitHub Pages as-is)
  // and the page loads them from there in production. In dev, Vite serves public/ itself.
  publicDir: 'public',
  build: { outDir: '../secret', emptyOutDir: true, copyPublicDir: false, target: 'es2022', chunkSizeWarningLimit: 900 },
});

import { defineConfig } from 'vite';

// Source lives in secret-space/, the built site is written to ../secret/ which Jekyll serves as-is at /secret/.
export default defineConfig({
  base: '/secret/',
  build: { outDir: '../secret', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 900 },
});

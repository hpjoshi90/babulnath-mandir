import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'site',
    emptyOutDir: true,
  },
  server: {
    host: true,
    port: 5173,
  },
});

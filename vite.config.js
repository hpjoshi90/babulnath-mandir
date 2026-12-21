import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'site',
    emptyOutDir: true,
    // Art textures are inlined and everything stays in one chunk, so the bundle can also be pasted into
    // a standalone offline HTML file (file:// blocks separate module chunks and WebGL image loads).
    assetsInlineLimit: 256 * 1024,
    chunkSizeWarningLimit: 1600,
  },
  server: {
    host: true,
    port: 5173,
  },
});

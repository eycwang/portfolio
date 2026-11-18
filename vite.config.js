import { defineConfig } from 'vite';

// base: './' so the build works on GitHub Pages or any sub-path.
export default defineConfig({
  base: './',
  // usePolling: file-change events are unreliable on this drive, so poll for edits.
  server: { host: '127.0.0.1', port: 5173, strictPort: true, open: false, watch: { usePolling: true, interval: 300 } },
});

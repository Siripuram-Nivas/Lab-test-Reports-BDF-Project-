import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Forward /api requests from the Vite dev server to the backend (port 5000).
      // This is a frontend-only proxy: the browser never makes a direct cross-origin
      // request to the backend, avoiding CORS issues since the backend does not set
      // CORS headers. Backend files are not modified.
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
})

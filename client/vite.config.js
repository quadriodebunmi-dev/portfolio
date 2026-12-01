import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the API runs on :5000. Proxying keeps requests same-origin so the admin session cookie works without CORS fuss.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
      '/files': 'http://localhost:5000',
      '/sitemap.xml': 'http://localhost:5000',
    },
  },
});

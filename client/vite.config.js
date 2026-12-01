import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the API runs on :5000. Proxying keeps requests same-origin so the admin session cookie works without CORS fuss.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'https://finessedeveloper.vercel.app',
      '/files': 'https://finessedeveloper.vercel.app',
      '/sitemap.xml': 'https://finessedeveloper.vercel.app',
    },
  },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In http mode, `npm run dev` proxies /api to the backend (default http://localhost:3000).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': process.env.VITE_API_PROXY || 'http://localhost:3000' },
  },
});

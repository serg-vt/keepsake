import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // During development the React app runs on :5173 and the API on :3000.
    // The proxy forwards every request starting with /api to the backend,
    // so the frontend can simply call fetch('/api/...') without CORS issues.
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000', // uploaded photos & videos
    },
  },
})

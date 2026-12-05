import react from '@vitejs/plugin-react'

import { defineConfig } from 'vite'

import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    strictPort: true,
    proxy: {
      '/api/': {
        target: process.env.SEARCH_API_TARGET || 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path: string) => path.slice('/api'.length),
      },
    },
  },
})

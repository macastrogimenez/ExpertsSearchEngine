// @ts-ignore -- The Tailwind Vite plugin is installed in Docker's node_modules volume.
import react from '@vitejs/plugin-react'

// @ts-ignore -- The Tailwind Vite plugin is installed in Docker's node_modules volume.
import { defineConfig } from 'vite'

// @ts-ignore -- The Tailwind Vite plugin is installed in Docker's node_modules volume.
import tailwindcss from '@tailwindcss/vite';

import { nodePolyfills } from 'vite-plugin-node-polyfills';



// https://vite.dev/config/
export default defineConfig(
  {
    plugins: [react(), tailwindcss(), nodePolyfills()],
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
    }
  }
)

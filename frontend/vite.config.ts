import { lookup } from 'node:dns/promises'

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(async () => {
  const target = process.env.SEARCH_API_TARGET || await lookup('backend').then(
    () => 'http://backend:8000',
    () => 'http://localhost:8000',
  )

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '^/api/(?:search|chat)(?:\\?|$)': {
          target,
          rewrite: (path: string) => path.slice('/api'.length),
        },
      },
    },
  }
})

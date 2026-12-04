import visitorLogin from './api/visitor-login.js'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'visitor-login',
    configureServer(server) {
      server.middlewares.use('/api/visitor-login', visitorLogin)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/visitor-login', visitorLogin)
    },
  }],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/discovery': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/discovery/, ''),
      },
    },
  },
  test: {
    environment: 'node',
  },
})

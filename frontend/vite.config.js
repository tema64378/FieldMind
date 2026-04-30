import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const frontendPort = Number(process.env.FRONTEND_PORT || 3000)
const backendPort = Number(process.env.BACKEND_PORT || 4000)
const proxyTarget = process.env.VITE_PROXY_TARGET || `http://127.0.0.1:${backendPort}`

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          query: ['@tanstack/react-query'],
        },
      },
    },
  },
  server: {
    port: frontendPort,
    open: false,
    proxy: {
      '^/api(/|$)': {
        target: proxyTarget,
        changeOrigin: true,
      },
    },
  }
})

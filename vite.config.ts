import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:80',
        changeOrigin: true,
      },
    },
    host: true, // ensures the server listens on all network interfaces
    port: 5174,
    watch: {
      usePolling: true // enables file watching in Docker environments
    }
  },
})

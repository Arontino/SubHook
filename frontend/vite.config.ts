import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: { '/api': process.env.API_TARGET || 'http://127.0.0.1:3000' },
  },
  preview: {
    port: 4173,
    proxy: { '/api': process.env.API_TARGET || 'http://127.0.0.1:3000' },
  },
})

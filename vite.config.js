import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      // Flask 后端代理
      '/health': {
        target: 'http://localhost:5000',
        changeOrigin: true
      },
      '/calculate': {
        target: 'http://localhost:5000',
        changeOrigin: true
      },
      // GeoServer WFS 代理
      '/geoserver': {
        target: 'http://localhost:8080',
        changeOrigin: true
      }
    }
  }
})

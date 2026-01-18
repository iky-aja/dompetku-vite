import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    host: true,        // INI PENTING
    port: 5174,
    strictPort: true
  }
})

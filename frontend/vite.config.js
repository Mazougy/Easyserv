import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const envDir = fileURLToPath(new URL('..', import.meta.url))

export default defineConfig(({ mode }) => {
  const { API_PORT = '8000', APP_TIMEZONE = 'Africa/Tunis' } = loadEnv(mode, envDir, '')
  const target = `http://127.0.0.1:${API_PORT}`
  const proxy = { '/api': target, '/uploads': target }

  return {
    base: process.env.VITE_BASE || '/',
    envDir,
    define: { 'import.meta.env.EASYSERV_TIMEZONE': JSON.stringify(APP_TIMEZONE) },
    plugins: [react()],
    server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy },
    preview: { host: '127.0.0.1', port: 4173, strictPort: true, proxy },
  }
})

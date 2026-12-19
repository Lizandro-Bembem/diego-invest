import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import type { ProxyOptions } from 'vite'

export default defineConfig(({ mode }) => {
  // Sem o prefixo VITE_, a chave fica só neste servidor e nunca vai para o navegador.
  const token = loadEnv(mode, process.cwd(), 'BRAPI_').BRAPI_TOKEN
  const proxy: Record<string, ProxyOptions> = {
    '/api/brapi/quote': {
      target: 'https://brapi.dev',
      changeOrigin: true,
      rewrite: (caminho) => caminho.replace('/api/brapi', '/api'),
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      configure: (p) => p.on('proxyReq', (req) => req.removeHeader('cookie')),
    },
  }
  return {
    plugins: [react(), tailwindcss()],
    // Só informa se há chave, nunca qual é.
    define: { 'import.meta.env.VITE_TEM_CHAVE_BRAPI': JSON.stringify(Boolean(token)) },
    server: { proxy },
    preview: { proxy },
  }
})

import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // O Yoast (análise de SEO do painel) usa o módulo `url` do Node, que não existe no navegador.
  resolve: { alias: [{ find: /^url$/, replacement: fileURLToPath(new URL('./src/lib/url-navegador.ts', import.meta.url)) }] },
  server: { host: true, port: 5173, watch: { usePolling: true } },
})
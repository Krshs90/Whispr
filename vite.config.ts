import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// The installed app loads from disk, where Electron can't add response headers,
// so its Content Security Policy goes into the page itself.
const csp = [
  "default-src 'self' https://www.desmos.com",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.desmos.com blob:",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline' https://www.desmos.com",
  "img-src 'self' data: https: http: blob:",
  "connect-src 'self' http://127.0.0.1:11434 https:",
  "font-src 'self' data: https:",
].join('; ')

const contentSecurityPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp }, injectTo: 'head-prepend' },
  ],
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), contentSecurityPolicy],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  }
})



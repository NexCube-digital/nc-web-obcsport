import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const securityHeaders = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self' 'sha256-5dtRYvLkLSw0UCa/Q5tMhtBRduBnwheV2SsSp3csZeA=' 'sha256-hHSjfPnHy+WDUs9LhShQFgoR9LQVR4Td2rAc7E/BEKs=' https://accounts.google.com https://accounts.google.com/gsi/ https://app.midtrans.com https://app.sandbox.midtrans.com",
    "style-src 'self' 'unsafe-inline' https://accounts.google.com",
    "img-src 'self' data: blob: https://obcgroup.co.id https://*.obcgroup.co.id https://*.obcgroup.id https://*.googleusercontent.com https://*.gstatic.com",
    "font-src 'self' data: https://*.gstatic.com",
    "connect-src 'self' https://obcgroup.co.id https://*.obcgroup.co.id https://*.obcgroup.id https://accounts.google.com https://accounts.google.com/gsi/ https://*.googleapis.com https://oauth2.googleapis.com https://api.midtrans.com https://api.sandbox.midtrans.com",
    "frame-src https://accounts.google.com https://accounts.google.com/gsi/ https://app.midtrans.com https://app.sandbox.midtrans.com",
  ].join('; '),
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
}

const developmentHeaders = {
  ...securityHeaders,
  'Content-Security-Policy': securityHeaders['Content-Security-Policy']
    .replace(/\s+'sha256-[^']+'/g, '')
    .replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")
    .replace(
      "connect-src 'self'",
      "connect-src 'self' https://*.ngrok-free.app ws://localhost:5173 http://localhost:3000 http://127.0.0.1:3000",
    )
    .replace(
      "img-src 'self'",
      "img-src 'self' https://*.ngrok-free.app http://localhost:3000 http://127.0.0.1:3000",
    )
    .replace('frame-src ', "worker-src 'self' blob:; frame-src "),
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss()
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-router-dom') || id.includes('/react/') || id.includes('/react-dom/')) return 'vendor-react'
            if (id.includes('/i18next') || id.includes('react-i18next')) return 'vendor-i18n'
            if (id.includes('/sonner/')) return 'vendor-toast'
          }
          return undefined
        },
      },
    },
  },
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
    headers: developmentHeaders,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    headers: securityHeaders,
  },
})

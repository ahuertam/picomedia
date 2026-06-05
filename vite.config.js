import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: '/picomedia/' para GitHub Pages en user/org site.
// Cambiar a '/' si se despliega en dominio propio (Cloudflare Pages, Vercel, etc).
export default defineConfig({
  plugins: [react()],
  base: '/picomedia/',
  test: {
    environment: 'jsdom',
    globals: true,
  },
})

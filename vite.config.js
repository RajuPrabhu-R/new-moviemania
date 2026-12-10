import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}']
      },
      includeAssets: ['Itachi-sharingan.png', 'No-Poster.png'],
      manifest: {
        name: 'MovieMania | Anime on Your Way',
        short_name: 'MovieMania',
        description: 'Cinematic anime streaming experience',
        theme_color: '#050507',
        background_color: '#050507',
        icons: [
          {
            src: 'Itachi-sharingan.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'Itachi-sharingan.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ],
        display: 'standalone',
        start_url: '/',
        orientation: 'portrait'
      }
    })
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'firebase-app': ['firebase/app'],
          'firebase-auth': ['firebase/auth'],
          'firebase-firestore': ['firebase/firestore'],
          'motion-vendor': ['gsap', '@studio-freight/lenis'],
          'ui-vendor': ['lucide-react']
        }
      }
    }
  }
})

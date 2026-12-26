import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt',
      injectRegister: false,
      injectManifest: {
        // Only Latin fonts are precached; other scripts load when needed.
        globPatterns: ['**/*.{js,css,html,svg}', 'icons/*.png', '**/*-latin-*.woff2'],
      },
      manifest: {
        id: '/',
        name: 'SceneHunt',
        short_name: 'SceneHunt',
        description: 'Discover movies and TV shows, see where to watch them, and keep a library that works offline.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#0b100d',
        theme_color: '#0b100d',
        categories: ['entertainment'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Search', url: '/search' },
          { name: 'Watchlist', url: '/library?shelf=watchlist' },
        ],
      },
    }),
  ],
})

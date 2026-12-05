import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      manifest: {
        name: 'Galeri Simülatörü', short_name: 'Galeri', lang: 'tr', start_url: './', display: 'standalone',
        theme_color: '#2a2d33', background_color: '#2a2d33',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }]
      },
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,svg}'] }
    })
  ],
  test: { environment: 'node' }
});

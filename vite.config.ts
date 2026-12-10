import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => ({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.png'],
      manifest: {
        id: '/',
        name: 'SMART POS',
        short_name: 'SMART POS',
        description: 'ระบบรับชำระเงินที่เรียบง่ายและทันสมัย',
        theme_color: '#008D36',
        background_color: '#003D1D',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [{src: '/icon.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable'}],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {cacheName: 'google-fonts-cache', expiration: {maxEntries: 10, maxAgeSeconds: 31536000}, cacheableResponse: {statuses: [0, 200]}},
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {cacheName: 'gstatic-fonts-cache', expiration: {maxEntries: 10, maxAgeSeconds: 31536000}, cacheableResponse: {statuses: [0, 200]}},
          },
        ],
      },
      devOptions: {enabled: process.env.DISABLE_HMR !== 'true', type: 'module'},
    }),
    {
      name: 'copy-unbundled-src-assets',
      apply: 'build',
      closeBundle(error?: Error): void {
        if (error) return;
        const distDir = path.resolve(__dirname, 'dist');
        const srcAssets = path.resolve(__dirname, 'src/assets');
        const distAssets = path.resolve(distDir, 'src/assets');
        if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
          fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
        }
      },
    },
  ],
  resolve: {alias: {'@': path.resolve(__dirname, '.')}},
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
}));

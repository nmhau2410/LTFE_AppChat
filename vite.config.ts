import path from 'path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),
        VitePWA({
            registerType: 'autoUpdate',
            devOptions: {
                enabled: true,
            },
            includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'sounds/*.wav'],
            manifest: {
                name: 'YumeChat',
                short_name: 'YumeChat',
                description: 'Ứng dụng nhắn tin YumeChat',
                lang: 'vi',
                scope: '/',
                start_url: '/chat',
                display: 'standalone',
                theme_color: '#2563eb',
                background_color: '#ffffff',
                icons: [
                    { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
                    { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
                    { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
                ],
            },
            workbox: {
                globPatterns: ['**/*.{js,css,html,svg,png,jpg,wav,woff2}'],
                navigateFallback: 'index.html',
                maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
            },
        }),
    ],
    resolve: {
        alias: {
            '@': path.resolve(import.meta.dirname, './src'),
        },
    },
})

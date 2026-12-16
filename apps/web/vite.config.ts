import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Percorso base di pubblicazione: "/" in locale, es. "/diet-app-v2/" su GitHub Pages (impostato dalla CI).
const rawBase = process.env.BASE_PATH ?? '/';
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

export default defineConfig({
  base,
  plugins: [
    react(),
    // PWA: installabile e apribile offline. Il service worker tiene in cache l'app (HTML, JS, CSS,
    // font, icone); i dati non passano da qui: restano nel browser e si sincronizzano a parte.
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Diet App',
        short_name: 'Diet App',
        description: 'Pianifica i pasti della dieta di tutta la famiglia e porta al supermercato la lista della spesa.',
        lang: 'it',
        start_url: `${base}pianificazione`,
        scope: base,
        display: 'standalone',
        theme_color: '#16a34a',
        background_color: '#f8fafc',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Alla prima installazione il service worker prende subito la pagina aperta; gli
        // aggiornamenti invece aspettano la conferma dell'utente (registerType: 'prompt').
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Solo i caratteri latini: gli altri alfabeti si scaricano se mai servissero.
        globIgnores: ['**/*-{cyrillic,cyrillic-ext,greek,greek-ext,vietnamese}-*.woff2'],
        // Le pagine dell'app sono rotte lato client: offline si apre sempre index.html.
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
});

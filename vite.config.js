import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { BASE, fullTitle, PAGE_META, pageUrl } from './src/lib/pages.js';

const escape = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const POLICY = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'";

/**
 * GitHub Pages serves files and nothing else. It answers /keyboard with
 * keyboard.html, so every page gets its own file with its own title. 404.html
 * catches the rest and lets the app send people home.
 */
function staticPages() {
    let root;
    let outDir;
    let isBuild = false;
    return {
        name: 'static-pages',
        configResolved(config) {
            root = config.root;
            outDir = path.resolve(config.root, config.build.outDir);
            isBuild = config.command === 'build';
        },
        // The policy is added at build only, because the development server relies on inline scripts.
        transformIndexHtml: {
            order: 'post',
            handler: html => {
                const page = html.replaceAll('__SITE_URL__', pageUrl(''));
                return isBuild
                    ? page.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${POLICY}" />`)
                    : page;
            },
        },
        closeBundle: {
            order: 'post',
            sequential: true,
            handler() {
                if (!isBuild) return;
                const html = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
                const home = PAGE_META[''][1];
                for (const [page, [, description]] of Object.entries(PAGE_META)) {
                    if (!page) continue;
                    fs.writeFileSync(path.join(outDir, `${page}.html`), html
                        .replaceAll(escape(fullTitle('')), escape(fullTitle(page)))
                        .replaceAll(escape(home), escape(description))
                        .replaceAll(`"${pageUrl('')}"`, `"${pageUrl(page)}"`));
                }
                fs.writeFileSync(path.join(outDir, '404.html'), html);
                fs.writeFileSync(path.join(outDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(PAGE_META).filter(p => p !== 'report').map(p => `  <url><loc>${pageUrl(p)}</loc></url>`).join('\n')}\n</urlset>\n`);
                for (const name of ['LICENSE', 'THIRD_PARTY_NOTICES.txt']) {
                    fs.copyFileSync(path.join(root, name), path.join(outDir, name));
                }
            },
        },
    };
}

export default defineConfig({
    base: BASE,
    plugins: [
        react(),
        VitePWA({
            registerType: 'autoUpdate',
            manifest: {
                id: BASE,
                scope: BASE,
                start_url: BASE,
                name: 'Kitworthy',
                short_name: 'Kitworthy',
                description: PAGE_META[''][1],
                categories: ['utilities'],
                theme_color: '#ffffff',
                background_color: '#ffffff',
                display: 'standalone',
                icons: [
                    { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
                    { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
                    { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
                    { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' },
                ],
                shortcuts: [
                    { name: 'Test the keyboard', url: 'keyboard' },
                    { name: 'Test the microphone', url: 'microphone' },
                    { name: 'Test the screen', url: 'screen' },
                ],
            },
            workbox: { globPatterns: ['index.html', '**/*.{js,css,svg,png,woff2,txt}'], globIgnores: ['share.png'], cleanupOutdatedCaches: true, clientsClaim: true, skipWaiting: true },
        }),
        staticPages(),
    ],
    server: { port: 19776, strictPort: true },
    preview: { port: 20026, strictPort: true },
    test: { globals: true, environment: 'jsdom' },
});

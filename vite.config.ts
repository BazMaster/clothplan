import vue from '@vitejs/plugin-vue';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * The built page may load only its own files and may not send anything anywhere.
 * The development server needs more freedom, so the rule is added at build time.
 */
const contentSecurityPolicy: Plugin = {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
        {
            tag: 'meta',
            attrs: {
                'http-equiv': 'Content-Security-Policy',
                content: [
                    "default-src 'none'",
                    "script-src 'self'",
                    "worker-src 'self'",
                    "style-src 'self'",
                    "font-src 'self'",
                    "img-src 'self' data:",
                    "connect-src 'none'",
                    "base-uri 'none'",
                    "form-action 'none'",
                ].join('; '),
            },
            injectTo: 'head-prepend',
        },
    ],
};

export default defineConfig({
    // Relative paths, so the site works in any folder, for example on GitHub Pages.
    base: './',
    plugins: [vue(), contentSecurityPolicy],
    // Fonts stay separate files: the content policy does not allow data: fonts.
    build: { target: 'es2022', assetsInlineLimit: 0 },
    worker: { format: 'es' },
    test: {
        include: ['tests/**/*.test.ts'],
        // Core tests need no browser. Component tests ask for jsdom in the file.
        environment: 'node',
        testTimeout: 30_000,
    },
});

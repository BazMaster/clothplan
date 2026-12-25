import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import vue from 'eslint-plugin-vue';
import ts from 'typescript-eslint';

export default defineConfig(
    { ignores: ['dist/', '.local/', 'playwright-report/', 'test-results/'] },
    js.configs.recommended,
    ts.configs.strict,
    vue.configs['flat/recommended'],
    {
        files: ['**/*.vue'],
        languageOptions: { parserOptions: { parser: ts.parser } },
    },
    {
        rules: {
            // TypeScript already finds unknown names.
            'no-undef': 'off',
            'vue/html-indent': ['error', 4],
            'vue/html-self-closing': ['error', { html: { void: 'always' } }],
            'vue/max-attributes-per-line': ['error', { singleline: 3 }],
            'vue/singleline-html-element-content-newline': 'off',
            'vue/no-v-html': 'error',
        },
    },
    {
        files: ['src/core/**'],
        rules: {
            'no-restricted-imports': ['error', { patterns: ['vue', '../ui/*', '../share/*', '../i18n/*'] }],
        },
    },
);

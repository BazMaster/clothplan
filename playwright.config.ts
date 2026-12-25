import { defineConfig, devices } from '@playwright/test';

const address = 'http://localhost:8161';

/** The tests use the built site, with the same content policy as in production. */
export default defineConfig({
    testDir: 'e2e',
    // WebKit on a busy Windows computer needs almost 20 s for the longest test.
    timeout: 60_000,
    fullyParallel: true,
    workers: 2,
    forbidOnly: Boolean(process.env.CI),
    retries: 0,
    reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
    use: { baseURL: address, locale: 'en-GB', trace: 'retain-on-failure' },
    webServer: {
        command: 'npm run build && npm run preview',
        url: address,
        reuseExistingServer: false,
    },
    projects: [
        { name: 'chromium', use: devices['Desktop Chrome'] },
        { name: 'firefox', use: devices['Desktop Firefox'] },
        { name: 'webkit', use: devices['Desktop Safari'] },
    ],
});

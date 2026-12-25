/**
 * Takes the pictures for the documentation from the built site:
 * `npm run build`, `npm run preview`, then `npm run screenshots`.
 */
import { chromium, type Page } from '@playwright/test';

const address = 'http://localhost:8161';
const folder = process.argv[2] ?? 'docs/media';
const browser = await chromium.launch();

async function open(width: number, height: number, colorScheme: 'light' | 'dark', locale = 'en-GB') {
    const context = await browser.newContext({
        viewport: { width, height },
        colorScheme,
        locale,
        deviceScaleFactor: 1.5,
    });
    const page = await context.newPage();
    await page.goto(address);
    await finished(page);
    return page;
}

async function finished(page: Page): Promise<void> {
    await page.locator('[data-done="true"]').waitFor({ timeout: 60_000 });
    await page.evaluate(() => document.fonts.ready);
}

const desktop = await open(1360, 900, 'light');
await desktop.screenshot({ path: `${folder}/desktop.png` });

const dark = await open(1360, 900, 'dark', 'ro-RO');
await dark.screenshot({ path: `${folder}/dark.png` });

const phone = await open(390, 844, 'light', 'ru-RU');
await phone.locator('#map-title').evaluate((title) => {
    title.scrollIntoView();
});
await phone.screenshot({ path: `${folder}/phone-map.png` });

await browser.close();

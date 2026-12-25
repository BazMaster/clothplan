import { readFile } from 'node:fs/promises';
import { expect, test as base, type Page } from '@playwright/test';

/** Every test fails if the page writes an error to the console or asks another site. */
const test = base.extend({
    page: async ({ page, baseURL }, use) => {
        const problems: string[] = [];
        page.on('console', (message) => {
            if (message.type() === 'error' || message.type() === 'warning') {
                problems.push(message.text());
            }
        });
        page.on('pageerror', (error) => problems.push(error.message));
        page.on('request', (request) => {
            const url = request.url();
            if (!url.startsWith(baseURL ?? '') && !/^(blob|data):/.test(url)) {
                problems.push(`request to ${url}`);
            }
        });
        await use(page);
        expect(problems).toEqual([]);
    },
});

const finished = (page: Page) =>
    expect(page.locator('[data-done="true"]')).toBeVisible({ timeout: 30_000 });

/** One part of 100 x 50 cm, two pieces, on a 140 cm roll without extras. */
async function enterSimplePlan(page: Page): Promise<void> {
    await page.getByRole('button', { name: 'Clear all' }).click();
    await page.getByLabel('Name of part 1').fill('Bench');
    await page.getByLabel('Length', { exact: true }).fill('100');
    await page.getByLabel('Width', { exact: true }).fill('50');
    await page.getByLabel('Pieces', { exact: true }).fill('2');
    await page.getByLabel('Extra cloth on each side').fill('0');
    await page.getByLabel('Gap between pieces').fill('0');
    await page.getByLabel('Spare, %').fill('0');
}

test('shows an example, then calculates a new plan', async ({ page }) => {
    await page.goto('./');
    await finished(page);
    await expect(page.locator('.scroll .map-piece')).toHaveCount(14);
    await expect(page.getByTestId('used')).toHaveText('3.22 m');
    await expect(page.getByTestId('spare')).toHaveText('0.18 m');

    await enterSimplePlan(page);
    await finished(page);
    await expect(page.getByTestId('buy')).toHaveText('1');
    await expect(page.getByTestId('verdict')).toHaveText('This is the shortest possible length.');
    await expect(page.getByRole('row')).toHaveCount(3);

    await page.getByLabel('Price per metre').fill('12,50');
    await expect(page.getByTestId('price')).toHaveText('12.50');

    // Three pieces of 50 cm do not fit across 140 cm, so a second row is needed.
    await page.getByLabel('Do not turn this part').check();
    await page.getByLabel('Pieces', { exact: true }).fill('3');
    await expect(page.getByTestId('buy')).toHaveText('2');

    await page.reload();
    await expect(page.getByLabel('Name of part 1')).toHaveValue('Bench');
    await expect(page.getByTestId('buy')).toHaveText('2');
});

test('names a part that does not fit and lays out the rest', async ({ page }) => {
    await page.goto('./');
    await enterSimplePlan(page);
    await page.getByRole('button', { name: 'Add a part' }).click();
    await expect(page.getByLabel('Name of part 2')).toBeFocused();
    await page.getByLabel('Name of part 2').fill('Curtain');
    const second = page.getByRole('group', { name: 'Part 2' });
    await second.getByLabel('Length', { exact: true }).fill('150');
    await expect(page.getByText('1 part is not finished and is not counted.')).toBeVisible();
    await second.getByLabel('Width', { exact: true }).fill('160');
    await expect(page.getByText('Part 2 (Curtain) does not fit')).toBeVisible();
    await finished(page);
    await expect(page.locator('.scroll .map-piece')).toHaveCount(2);

    await page.getByRole('button', { name: 'Remove part 2' }).click();
    await expect(page.getByText('does not fit')).toHaveCount(0);
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByLabel('Name of part 2')).toHaveValue('Curtain');
});

test('changes units without changing the sizes', async ({ page }) => {
    await page.goto('./');
    await enterSimplePlan(page);
    await page.getByText('inches', { exact: true }).click();
    await expect(page.getByLabel('Length', { exact: true })).toHaveValue('39.3701');
    await page.getByText('yards', { exact: true }).click();
    await finished(page);
    await expect(page.getByTestId('buy')).toHaveText('1.125');
    await page.getByText('cm', { exact: true }).click();
    await expect(page.getByLabel('Length', { exact: true })).toHaveValue('100');
});

test('switches the language and remembers it', async ({ page }) => {
    await page.goto('./');
    await page.getByLabel('Language').selectOption('ru');
    await expect(page.getByRole('heading', { name: 'Что обтянуть' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await finished(page);
    await expect(page.getByTestId('buy')).toHaveText('3,4');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Что обтянуть' })).toBeVisible();
    await page.getByLabel('Язык').selectOption('ro');
    await expect(page.getByRole('heading', { name: 'Piese de tapițat' })).toBeVisible();
});

test('opens a shared link and keeps the own plan safe', async ({ page, browser, baseURL }) => {
    await page.goto('./');
    await enterSimplePlan(page);
    await finished(page);
    await page.getByRole('button', { name: 'Copy link' }).click();
    const link = await page.getByLabel('Link to this plan').inputValue();
    expect(link).toContain('#plan=1.');

    const context = await browser.newContext({ baseURL, locale: 'en-GB' });
    const other = await context.newPage();
    await other.goto('./');
    await other.getByLabel('Name of part 1').fill('My own part');
    await other.goto(link);
    await expect(other.getByLabel('Name of part 1')).toHaveValue('Bench');
    await finished(other);
    await expect(other.getByTestId('buy')).toHaveText('1');
    await other.getByRole('button', { name: 'Back to my plan' }).click();
    await expect(other.getByLabel('Name of part 1')).toHaveValue('My own part');
    await context.close();
});

test('survives a hostile link', async ({ page }) => {
    const name = '<img src=x onerror="document.title=1">';
    const data = ['mm', 'm', 0, [2_800_000, 0, 0, 0, 0, 0, 0], [[name, 1e6, 1e6, 0, 1, 0]]];
    await page.goto(`./#plan=1.${Buffer.from(JSON.stringify(data)).toString('base64url')}`);
    await expect(page.getByLabel('Name of part 1')).toHaveValue(name);
    await finished(page);
    await expect(page.locator('img')).toHaveCount(0);
    await expect(page).toHaveTitle(/^ClothPlan/);

    await page.goto('./#plan=1.AAAA');
    await expect(page.getByText('The link is damaged')).toBeVisible();
    await finished(page);
});

test('saves the map and the list', async ({ page }) => {
    await page.goto('./');
    await enterSimplePlan(page);
    await page.getByLabel('Name of part 1').fill('=Bench');
    await finished(page);
    const save = async (button: string): Promise<string> => {
        const download = page.waitForEvent('download');
        await page.getByRole('button', { name: button }).click();
        return readFile(await (await download).path(), 'utf8');
    };
    expect(await save('Save list (CSV)')).toContain("1,1,'=Bench,100,50,0,0,no");
    const svg = await save('Save map (SVG)');
    expect(svg).toMatch(/^<svg xmlns/);
    expect(svg.match(/<g>/g)).toHaveLength(2);
});

test('prints the map and the list without the form', async ({ page }) => {
    await page.goto('./');
    await finished(page);
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.print-only .map')).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.getByTestId('buy')).toBeVisible();
    await expect(page.locator('.inputs')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Print' })).toBeHidden();
});

test('works on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('./');
    await finished(page);
    const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    await page.getByRole('link', { name: 'Buy 3.4 metres' }).click();
    await expect(page.getByTestId('buy')).toBeInViewport();
    // The roll runs from top to bottom, and the whole width is visible.
    const map = await page.locator('.scroll .map').boundingBox();
    expect(map?.height).toBeGreaterThan(map?.width ?? Infinity);
    expect(map?.width).toBeLessThanOrEqual(360);
});

test('can be used with the keyboard', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Safari moves to links and buttons only with a system setting');
    await page.goto('./');
    await finished(page);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to the result' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#result')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Copy link' })).toBeFocused();
});

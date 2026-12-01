import { test, expect } from '@playwright/test';
import { pages } from '../../playwright.config.common';

test.describe('Yoast JSON-LD', () => {
    pages.forEach((url) => {
        test(url, async ({ page }) => {
            const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
            expect(response?.ok(), `страница ${url} не открылась`).toBeTruthy();

            const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
            expect(blocks.length, `на ${url} нет JSON-LD`).toBeGreaterThan(0);

            const serialized = blocks
                .map((block) => JSON.stringify(JSON.parse(block)))
                .join('\n');
            expect(serialized).toContain('schema.org');
            expect(serialized).toMatch(/WebPage|Article|CollectionPage/);
        });
    });
});

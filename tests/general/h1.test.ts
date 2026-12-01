import { test, expect } from '@playwright/test';
import { pages } from '../../playwright.config.common';

test.describe('h1', () => {
    pages.forEach((url) => {
        test(url, async ({ page }) => {
            const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
            expect(response?.ok(), `страница ${url} не открылась`).toBeTruthy();
            const h1 = page.locator('h1');
            const count = await h1.count();
            await expect(count).toEqual(1);
        });
    });
});

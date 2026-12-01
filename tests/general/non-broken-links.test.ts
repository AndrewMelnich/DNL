import { test, expect } from '@playwright/test';
import { pages } from '../../playwright.config.common';

test.describe('Non-broken links', () => {
    pages.forEach((url) => {
        test(url, async ({ page }) => {
            test.setTimeout(120_000);
            const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
            expect(response?.ok(), `страница ${url} не открылась`).toBeTruthy();

            const links = await page.evaluate(() => {
                const origin = location.origin;
                return [
                    ...new Set(
                        [...document.querySelectorAll('a[href]')]
                            .map((el) => (el as HTMLAnchorElement).href)
                            .filter((href) => href.startsWith(origin) && !href.includes('#')),
                    ),
                ];
            });

            const broken: string[] = [];
            for (const link of links) {
                const result = await page.request.get(link, { maxRedirects: 5 });
                if (result.status() >= 400) broken.push(`${result.status()} ${link}`);
            }
            expect(broken, broken.join('\n')).toEqual([]);
        });
    });
});

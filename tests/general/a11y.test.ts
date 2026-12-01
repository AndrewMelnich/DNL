import { Page, expect, test } from '@playwright/test';
import { RunOptions } from 'axe-core';
import fs from 'fs';
import { pages } from '../../playwright.config.common';

const injectAxe = async (page: Page): Promise<void> => {
    const axePath = new URL('../../node_modules/axe-core/axe.min.js', import.meta.url);
    const axe: string = fs.readFileSync(axePath, 'utf8');
    await page.evaluate((axe: string) => window.eval(axe), axe);
};

const getAxeResults = async (page: Page, context?: any, options?: any): Promise<any> => {
    const result = await page.evaluate(
        (args: any) => {
            const [context, options] = args;
            return (window as any).axe.run(context || window.document, options);
        },
        [context, options],
    );

    return result;
};

const options: RunOptions = {
    iframes: false,
    rules: {
        'color-contrast': { enabled: false },
        'link-in-text-block': { enabled: false },
        'image-alt': { enabled: false },
        'meta-viewport': { enabled: false },
    },
};

test.describe('Accessibility', () => {
    pages.forEach((url) => {
        test(url, async ({ page }) => {
            const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
            expect(response?.ok(), `страница ${url} не открылась`).toBeTruthy();
            await injectAxe(page);
            const violations = (
                await getAxeResults(page, { exclude: [['.wpcf7_hp_field']] }, options)
            ).violations.filter(
                (violation: any) => ['serious', 'critical'].includes(violation.impact || ''),
            );

            expect(
                violations.length,
                [
                    `${violations.length} accessibility violations were detected:`,
                    violations
                        .map((violation: any) =>
                            [
                                `ID: ${violation.id}`,
                                `Title: ${violation.help}`,
                                `Description: ${violation.description}`,
                                `Impact: ${violation.impact}`,
                                `Amount: ${violation.nodes.length}`,
                                `Nodes: ${violation.nodes.map(
                                    (node: any) => `
                            \nHTML: ${node.html}
                            \nHint: ${node.failureSummary}
                        `,
                                )}`,
                                `Read more: ${violation.helpUrl}`,
                                `Tags: ${violation.tags}`,
                            ].join('\n\n'),
                        )
                        .join('\n\n'),
                ].join('\n\n'),
            ).toEqual(0);
        });
    });
});

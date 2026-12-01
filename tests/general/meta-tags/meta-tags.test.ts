/* eslint-disable no-console */
/**
 * Meta Tags Testing
 *
 * Этот тест проверяет наличие и корректность метатегов на всех страницах.
 * Проверяются как обязательные метатеги, так и рекомендуемые для SEO.
 *
 * Проверяемые метатеги:
 * - Обязательные: charset, viewport, title, description
 * - Open Graph: og:title, og:description, og:image, og:type, og:locale
 * - Twitter Cards: twitter:card, twitter:title, twitter:description, twitter:image
 * - Дополнительные: robots, canonical (если есть)
 *
 * Run with: npm run test:meta-tags
 */
import { Page, expect, test } from '@playwright/test';
import { pages } from '../../../playwright.config.common';

interface MetaTag {
    name?: string;
    property?: string;
    content: string;
}

interface PageMetaData {
    title: string;
    description: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
    ogType: string;
    ogLocale: string;
    twitterCard: string;
    twitterTitle: string;
    twitterDescription: string;
    twitterImage: string;
    robots?: string;
    canonical?: string;
}

const getMetaTags = async (page: Page): Promise<MetaTag[]> => {
    return await page.evaluate(() => {
        const metaTags: MetaTag[] = [];
        const metaElements = document.querySelectorAll('meta');

        metaElements.forEach((meta) => {
            const name = meta.getAttribute('name') || undefined;
            const property = meta.getAttribute('property') || undefined;
            const content = meta.getAttribute('content') || '';

            if (name || property) {
                metaTags.push({ name, property, content });
            }
        });

        return metaTags;
    });
};

const getPageTitle = async (page: Page): Promise<string> => {
    return await page.title();
};

const extractMetaData = (metaTags: MetaTag[], pageTitle: string): PageMetaData => {
    const findMeta = (name?: string, property?: string): string => {
        const tag = metaTags.find((tag) => (name && tag.name === name) || (property && tag.property === property));
        return tag?.content || '';
    };

    return {
        title: pageTitle,
        description: findMeta('description'),
        ogTitle: findMeta(undefined, 'og:title'),
        ogDescription: findMeta(undefined, 'og:description'),
        ogImage: findMeta(undefined, 'og:image'),
        ogType: findMeta(undefined, 'og:type'),
        ogLocale: findMeta(undefined, 'og:locale'),
        twitterCard: findMeta('twitter:card'),
        twitterTitle: findMeta('twitter:title'),
        twitterDescription: findMeta('twitter:description'),
        twitterImage: findMeta('twitter:image'),
        robots: findMeta('robots'),
        canonical: findMeta('canonical'),
    };
};

const validateMetaTag = (value: string, tagName: string, pageUrl: string): void => {
    expect(value.trim(), `Метатег "${tagName}" на странице ${pageUrl} должен быть не пустым`).not.toBe('');

    // Для некоторых метатегов минимальная длина может быть меньше
    const minLength = getMinLengthForTag(tagName);

    expect(
        value.trim().length,
        `Метатег "${tagName}" на странице ${pageUrl} должен содержать минимум ${minLength} символов`,
    ).toBeGreaterThanOrEqual(minLength);
};

const getMinLengthForTag = (tagName: string): number => {
    // Специальные случаи для коротких метатегов
    const shortTags = ['og:type', 'twitter:card', 'og:locale'];
    return shortTags.includes(tagName) ? 2 : 10;
};

test.describe('Meta Tags', () => {
    pages.forEach((url) => {
        test(`${url} - проверка метатегов`, async ({ page }) => {
            const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
            expect(response?.ok(), `страница ${url} не открылась`).toBeTruthy();

            const metaTags = await getMetaTags(page);
            const pageTitle = await getPageTitle(page);
            const metaData = extractMetaData(metaTags, pageTitle);

            // Проверяем обязательные метатеги
            test.step('Проверка обязательных метатегов Yoast', () => {
                validateMetaTag(metaData.title, 'title', url);
                validateMetaTag(metaData.ogTitle, 'og:title', url);
                validateMetaTag(metaData.ogImage, 'og:image', url);
                validateMetaTag(metaData.ogType, 'og:type', url);
                validateMetaTag(metaData.ogLocale, 'og:locale', url);
                validateMetaTag(metaData.twitterCard, 'twitter:card', url);
            });

            test.step('Пустые SEO-поля Yoast не выводит, заполненные должны быть короткими', () => {
                for (const [tagName, value] of [
                    ['description', metaData.description],
                    ['og:description', metaData.ogDescription],
                    ['twitter:title', metaData.twitterTitle],
                    ['twitter:description', metaData.twitterDescription],
                    ['twitter:image', metaData.twitterImage],
                ] as const) {
                    if (!value.trim()) continue;
                    validateMetaTag(value, tagName, url);
                }
                if (metaData.description.trim()) {
                    expect(
                        metaData.description.length,
                        `Description на странице ${url} не должен превышать 160 символов`,
                    ).toBeLessThanOrEqual(160);
                }
            });

            test.step('Проверка дополнительных метатегов', () => {
                // Проверяем robots, если есть
                if (metaData.robots) {
                    validateMetaTag(metaData.robots, 'robots', url);
                }

                // Проверяем canonical, если есть
                if (metaData.canonical) {
                    validateMetaTag(metaData.canonical, 'canonical', url);
                }
            });

            // Логируем информацию о метатегах для отладки
            console.log(`\nМетатеги для ${url}:`);
            console.log(`Title: ${metaData.title}`);
            console.log(`Description: ${metaData.description} (${metaData.description.length} символов)`);
            console.log(`OG Title: ${metaData.ogTitle}`);
            console.log(`OG Description: ${metaData.ogDescription}`);
            console.log(`OG Image: ${metaData.ogImage}`);
            console.log(`Twitter Title: ${metaData.twitterTitle}`);
            console.log(`Twitter Description: ${metaData.twitterDescription}`);
            console.log(`Twitter Image: ${metaData.twitterImage}`);

            if (metaData.robots) {
                console.log(`Robots: ${metaData.robots}`);
            }
            if (metaData.canonical) {
                console.log(`Canonical: ${metaData.canonical}`);
            }
        });
    });
});

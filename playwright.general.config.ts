import { defineConfig, devices } from '@playwright/test';

const username = process.env.TEST_BASIC_USER;
const password = process.env.TEST_BASIC_PASS;

export default defineConfig({
    testDir: './tests/general',
    testMatch: '**/*.test.ts',
    forbidOnly: Boolean(process.env.CI),
    timeout: 45_000,
    workers: 1,
    use: {
        baseURL: process.env.TEST_BASE_URL || 'https://dnl.chipsa.ru',
        headless: true,
        navigationTimeout: 30_000,
        trace: 'retain-on-failure',
        httpCredentials: username && password ? { username, password } : undefined,
    },
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
        },
    ],
});

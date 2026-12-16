import {defineConfig} from '@playwright/test';

const isContinuousIntegration = process.env.CI !== undefined;

export default defineConfig({
  testDir: 'tests/end-to-end',
  outputDir: 'test-results',
  reporter: 'list',
  forbidOnly: isContinuousIntegration,
  retries: isContinuousIntegration ? 1 : 0,
});

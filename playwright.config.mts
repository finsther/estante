import {defineConfig} from '@playwright/test';

export default defineConfig({
  testDir: 'tests/end-to-end',
  outputDir: 'test-results',
  reporter: 'list',
});

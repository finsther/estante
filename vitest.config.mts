import react from '@vitejs/plugin-react';
import {defineConfig} from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'main',
          include: ['src/main/**/*.test.ts', 'src/shared/**/*.test.ts', 'src/worker/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        plugins: [react()],
        css: {modules: {localsConvention: 'camelCaseOnly'}},
        test: {
          name: 'renderer',
          include: ['src/renderer/**/*.test.{ts,tsx}'],
          environment: 'jsdom',
          setupFiles: [
            'src/renderer/testing/clean-up-after-each-test.ts',
            'src/renderer/testing/stub-layout-apis.ts',
            'src/renderer/testing/stub-gamepad-api.ts',
          ],
          // material-color-utilities 0.4.0 has one import without a file extension, which only a bundler resolves.
          server: {deps: {inline: ['@material/material-color-utilities']}},
          css: {include: [/theme\/tokens\.css/]},
        },
      },
    ],
  },
});

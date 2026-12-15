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
          include: ['src/renderer/**/*.test.tsx'],
          environment: 'jsdom',
          setupFiles: ['src/renderer/testing/clean-up-after-each-test.ts'],
        },
      },
    ],
  },
});

import react from '@vitejs/plugin-react';
import {defineConfig} from 'electron-vite';

export default defineConfig({
  main: {
    build: {
      rolldownOptions: {
        input: {
          index: 'src/main/index.ts',
          worker: 'src/worker/index.ts',
        },
      },
    },
  },
  preload: {
    build: {externalizeDeps: false},
  },
  renderer: {
    plugins: [react()],
    css: {modules: {localsConvention: 'camelCaseOnly'}},
  },
});

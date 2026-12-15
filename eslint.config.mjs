import eslint from '@eslint/js';
import prettier from 'eslint-config-prettier';
import {createNodeResolver, importX} from 'eslint-plugin-import-x';
import reactHooks from 'eslint-plugin-react-hooks';
import unicorn from 'eslint-plugin-unicorn';
import {defineConfig} from 'eslint/config';
import typescriptEslint from 'typescript-eslint';

const layerBoundaries = [
  {
    target: './src/main/domain',
    from: [
      './src/main/application',
      './src/main/ports',
      './src/main/infrastructure',
      './src/main/ipc',
      './src/main/index.ts',
      './src/worker',
      './src/preload',
      './src/renderer',
    ],
    message: 'domain holds pure rules and imports nothing else from the project.',
  },
  {
    target: './src/main/application',
    from: ['./src/main/infrastructure', './src/main/ipc', './src/main/index.ts'],
    message: 'application depends on ports, never on their implementations.',
  },
  {
    target: './src/renderer',
    from: ['./src/main', './src/worker', './src/preload'],
    message: 'The renderer only talks to the main process through src/shared/contract.',
  },
  {
    target: './src/shared',
    from: ['./src/main', './src/worker', './src/preload', './src/renderer'],
    message: 'shared is imported by every process and imports none of them.',
  },
];

export default defineConfig(
  {ignores: ['out/', 'release/', 'coverage/', 'node_modules/']},
  eslint.configs.recommended,
  typescriptEslint.configs.strictTypeChecked,
  typescriptEslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {projectService: true, tsconfigRootDir: import.meta.dirname},
    },
  },
  {
    files: ['**/*.mjs'],
    extends: [typescriptEslint.configs.disableTypeChecked],
  },
  {
    plugins: {'import-x': importX, unicorn},
    settings: {
      'import-x/resolver-next': [createNodeResolver({extensions: ['.ts', '.tsx', '.mts', '.js']})],
    },
    rules: {
      'import-x/no-restricted-paths': ['error', {zones: layerBoundaries}],
      'unicorn/name-replacements': [
        'error',
        {
          checkFilenames: true,
          allowList: {ipcMain: true, ipcRenderer: true},
          replacements: {application: false, applications: false, configuration: false},
        },
      ],
      'unicorn/filename-case': [
        'error',
        {case: 'kebabCase', ignore: [String.raw`^[a-z]{2}-[A-Z]{2}\.ts$`]},
      ],
      '@typescript-eslint/naming-convention': [
        'error',
        {selector: 'default', format: ['camelCase']},
        {selector: 'import', format: ['camelCase', 'PascalCase']},
        {selector: 'variable', format: ['camelCase', 'UPPER_CASE']},
        {
          selector: 'variable',
          modifiers: ['const', 'global'],
          format: ['camelCase', 'UPPER_CASE', 'PascalCase'],
        },
        {selector: 'function', format: ['camelCase', 'PascalCase']},
        {selector: 'parameter', format: ['camelCase'], leadingUnderscore: 'forbid'},
        {selector: 'typeLike', format: ['PascalCase']},
        {selector: 'enumMember', format: ['PascalCase']},
        {selector: 'objectLiteralProperty', format: null},
        {selector: 'typeProperty', format: null},
      ],
    },
  },
  {
    files: ['src/main/application/**/*.test.ts'],
    rules: {
      // Use cases are tested against a real in-memory SQLite database, as the architecture asks.
      'import-x/no-restricted-paths': 'off',
    },
  },
  {
    files: ['src/renderer/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat['recommended-latest']],
  },
  {
    files: ['src/main/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'electron',
                'node:*',
                'better-sqlite3',
                'drizzle-orm',
                'drizzle-orm/*',
                'axios',
              ],
              message: 'domain stays free of platform and infrastructure.',
            },
          ],
        },
      ],
    },
  },
  prettier,
);

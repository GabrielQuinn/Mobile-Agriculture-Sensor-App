import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  globalIgnores(['dist', 'coverage', '.superpowers']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
  {
    // Only src/storage may talk to the database directly (docs/STORAGE.md).
    // Everything else uses the functions in src/storage/sampleRepository.ts.
    files: ['**/*.{ts,tsx}'],
    ignores: ['src/storage/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'dexie',
              message: 'Use the functions in src/storage/sampleRepository.ts instead.',
            },
          ],
          patterns: [
            {
              group: ['**/storage/database', '**/storage/database.ts'],
              message: 'Use the functions in src/storage/sampleRepository.ts instead.',
            },
          ],
        },
      ],
    },
  },
]);

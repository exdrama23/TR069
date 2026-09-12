import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    name: 'enforce-barrel-imports',
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          {
            group: ['@/modules/*/components/*', '@/modules/*/hooks/*', '@/modules/*/services/*', '@/modules/*/types/*', '@/modules/*/schemas/*', '@/modules/*/queues/*', '@/modules/*/models/*'],
            message: 'Import from the module barrel (@/modules/<name>) instead of deep-importing internals.',
          },
          {
            group: ['**/modules/*/components/*', '**/modules/*/hooks/*', '**/modules/*/services/*', '**/modules/*/types/*', '**/modules/*/schemas/*', '**/modules/*/queues/*', '**/modules/*/models/*'],
            message: 'Import from the module barrel (../modules/<name>) instead of deep-importing internals.',
          },
          {
            group: ['**/shared/services/*', '**/shared/types/*', '**/shared/utils/*', '**/shared/components/*/*'],
            message: 'Import from the shared/ barrel instead of deep-importing.',
          },
        ],
      }],
    },
  },
])

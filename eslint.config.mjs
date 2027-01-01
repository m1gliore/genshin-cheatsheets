import path from 'node:path';
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';

const sharedExtends = [js.configs.recommended, ...tseslint.configs.recommended];
const sharedLanguageOptions = {
  ecmaVersion: 2022,
  sourceType: 'module',
  globals: globals.node,
};
const sharedRules = {
  '@typescript-eslint/no-unused-vars': [
    'error',
    { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
  ],
};

// Переносимый flat config для серверного TypeScript и общих типов.
// Без Express-специфичных правил: подходит и для будущей миграции на Nest.js.
export default defineConfig([
  globalIgnores(['**/dist/**', '**/node_modules/**']),
  {
    files: ['server/src/**/*.ts', 'server/tests/**/*.ts'],
    extends: sharedExtends,
    languageOptions: {
      ...sharedLanguageOptions,
      parserOptions: {
        tsconfigRootDir: path.resolve(import.meta.dirname, 'server'),
        // server/src/**/* входит в server/tsconfig.json, server/tests/**/* —
        // в server/tests/tsconfig.json. Оба проекта находятся projectService
        // по ближайшему tsconfig.json, allowDefaultProject не нужен.
        projectService: true,
      },
    },
    rules: sharedRules,
  },
  {
    files: ['shared/**/*.ts'],
    extends: sharedExtends,
    languageOptions: {
      ...sharedLanguageOptions,
      parserOptions: {
        tsconfigRootDir: path.resolve(import.meta.dirname, 'shared'),
        project: './tsconfig.json',
      },
    },
    rules: sharedRules,
  },
  {
    files: ['e2e/**/*.ts', 'playwright.config.ts'],
    extends: sharedExtends,
    languageOptions: {
      ...sharedLanguageOptions,
      parserOptions: {
        tsconfigRootDir: import.meta.dirname,
        project: './tsconfig.e2e.json',
      },
    },
    rules: sharedRules,
  },
]);

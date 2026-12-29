import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.ts', 'scripts/**/*.ts', 'packages/engine/src/**/*.ts'],
    rules: {
      'no-console': ['error', { allow: ['warn', 'error'] }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-floating-promises': 'off',
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-ignore': 'allow-with-description' }],
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      'no-var': 'error',
      'prefer-const': 'error',
      'no-unreachable': 'error',
      'no-duplicate-case': 'error',
      'no-cond-assign': ['error', 'always'],
      'no-debugger': 'error',
    },
  },
  { files: ['src/cli.ts', 'scripts/**/*.ts'], rules: { 'no-console': 'off' } },
  { files: ['**/*.test.ts'], rules: { 'no-console': 'off', '@typescript-eslint/no-explicit-any': 'off' } },
  { ignores: ['dist/', 'node_modules/', 'web/', '.worktrees/', '.claude/'] },
);

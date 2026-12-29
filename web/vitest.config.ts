import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest-setup.ts'],
    exclude: ['e2e/**', 'node_modules/**'],
  },
  resolve: {
    alias: {
      '@metra/engine': resolve(import.meta.dirname, '../packages/engine/src/index.ts'),
      '@engine': resolve(import.meta.dirname, '../src'),
      '@data': resolve(import.meta.dirname, '../data'),
    },
  },
});

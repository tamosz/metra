import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';

export default defineConfig({
  base: '/',
  plugins: [tailwindcss(), react()],
  resolve: {
    alias: {
      '@metra/engine': resolve(import.meta.dirname, '../packages/engine/src/index.ts'),
      '@engine': resolve(import.meta.dirname, '../src'),
      '@data': resolve(import.meta.dirname, '../data'),
    },
  },
});

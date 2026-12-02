import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      'react-native': 'react-native-web',
    },
  },
  test: {
    environment: 'node',
    include: ['packages/**/*.test.ts', 'apps/frontend/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**'],
  },
});

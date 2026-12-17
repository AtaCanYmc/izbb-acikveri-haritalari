import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      reportsDirectory: './coverage',
      include: [
        'src/features/maps/domain/**/*.ts',
        'src/features/maps/engines/**/*.ts',
        'src/features/maps/services/**/*.ts',
        'src/features/maps/utils/**/*.ts',
        'src/utils/**/*.ts',
      ],
      exclude: ['**/*.test.ts', '**/*.test.tsx', '**/workers/**'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});

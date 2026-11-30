import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [swc.vite()],
  test: {
    include: ['src/**/*.spec.ts'],
    restoreMocks: true,
    coverage: {
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.spec.ts', 'src/test/**', 'src/main.ts', 'src/migrations/**', 'src/config/data-source.ts'],
      reporter: ['text', 'html'],
    },
  },
});

// Build settings. Vite guide: https://vite.dev/guide/  GitHub Pages serves the site from a folder named after the repository; relative paths work there and at any other address.
import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';

export default defineConfig({
  base: './',
  plugins: [preact()],
  build: { target: 'es2023', chunkSizeWarningLimit: 1200, rolldownOptions: { input: ['index.html', 'check.html'] } },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 30_000 },
});

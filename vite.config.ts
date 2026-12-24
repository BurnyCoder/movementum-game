// Build settings. Vite guide: https://vite.dev/guide/  GitHub Pages serves the site under /movementum/, hence the base path.
import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/movementum/' : '/',
  plugins: [preact()],
  build: { target: 'es2023', chunkSizeWarningLimit: 1200 },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 30_000 },
});

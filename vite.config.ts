// Build settings. Vite guide: https://vite.dev/guide/  GitHub Pages serves the site from a folder named after the repository; relative paths work there and at any other address.
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { resolve } from 'node:path';

export default defineConfig(({ mode }) => ({
  base: './',
  server: { port: Number(loadEnv(mode, process.cwd()).VITE_PORT ?? 5173) }, // from .env: https://vite.dev/config/#using-environment-variables-in-config
  plugins: [preact()],
  resolve: { alias: { '@results': resolve(process.env.RESULTS ?? 'results') } }, // RESULTS=build/invented shows the results page with invented numbers, to test it
  build: { target: 'es2023', chunkSizeWarningLimit: 1200, rolldownOptions: { input: ['index.html', 'check.html', 'results.html'] } },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 30_000 },
}));

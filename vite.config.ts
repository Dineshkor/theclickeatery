/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { devMenuApi } from './server/devApi.ts';

export default defineConfig({
  plugins: [react(), tailwindcss(), devMenuApi()],
  build: {
    // Support older iOS Safari (iPhone 12 Pro Max / iOS 14+).
    target: ['es2019', 'safari14'],
  },
  test: {
    environment: 'jsdom',
    globals: true,
    // userEvent-driven UI tests (e.g. 20 sequential clicks) can exceed 5 s on a loaded machine.
    testTimeout: 15000,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
  },
});

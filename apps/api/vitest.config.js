import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globalSetup: ['./src/test/global-setup.js'],
    setupFiles: ['./src/test/setup-env.js'],
    hookTimeout: 60_000,
    testTimeout: 20_000,
  },
});

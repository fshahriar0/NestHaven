import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    hookTimeout:      60000,   // allow time for mongodb-memory-server binary download on first run
    testTimeout:      30000,
    pool:             'forks',
    singleFork:       true,
    fileParallelism:  false,   // run test files sequentially so cleanups don't race
    isolate:          false,   // share module registry so all files use the same mongoose instance
    globalSetup:      './__tests__/globalSetup.js',
    setupFiles:       ['./__tests__/vitestSetup.js'],
  },
});

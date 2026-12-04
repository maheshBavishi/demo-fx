import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@': import.meta.dirname,
      // Next.js resolves 'server-only' itself; in unit tests it is an empty module
      'server-only': path.resolve(import.meta.dirname, 'node_modules/next/dist/compiled/server-only/empty.js'),
    },
  },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' },
});

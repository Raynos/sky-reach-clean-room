import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  server: { host: true },
  test: {
    // Full-world fixtures build terrain, geometry and Rapier colliders in each worker.
    maxWorkers: 2,
    // Ignore duplicate suites from worktrees under .claude/.
    exclude: [...configDefaults.exclude, '.claude/**'],
  },
});

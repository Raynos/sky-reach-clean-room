import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  server: { host: true },
  // agent worktrees live under .claude/: their copies of the tests are not this checkout's
  test: { exclude: [...configDefaults.exclude, '.claude/**'] },
});

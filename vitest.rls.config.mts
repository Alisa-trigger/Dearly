import { defineConfig } from "vitest/config";

// Runs against the real Supabase development project in .env.local.
export default defineConfig({
  // One file at a time: many files creating accounts at once hit the project's sign-in rate limit.
  test: { include: ["supabase/tests/**/*.test.ts"], testTimeout: 30000, hookTimeout: 60000, fileParallelism: false },
});

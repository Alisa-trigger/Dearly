import { defineConfig } from "vitest/config";

// Starts a temporary Postgres on this computer.
export default defineConfig({
  test: { include: ["supabase/concurrency/**/*.test.ts"], testTimeout: 60000, fileParallelism: false },
});

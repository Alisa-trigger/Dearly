import { defineConfig } from "vitest/config";

// Drives a built app (pnpm build first) against the Supabase development project.
export default defineConfig({
  test: {
    include: ["supabase/e2e/**/*.test.ts"],
    globalSetup: ["supabase/e2e/server.ts"],
    // One file at a time: parallel files against one server caused connection resets.
    fileParallelism: false,
    testTimeout: 60000,
    hookTimeout: 60000,
  },
});

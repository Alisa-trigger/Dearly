import { defineConfig } from "vitest/config";

// Runs against the real Supabase development project in .env.local.
export default defineConfig({
  test: { include: ["supabase/tests/**/*.test.ts"], testTimeout: 30000, hookTimeout: 60000 },
});

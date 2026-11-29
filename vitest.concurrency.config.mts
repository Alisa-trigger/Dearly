import { defineConfig } from "vitest/config";

const concurrency = "supabase/concurrency/**/*.test.ts";
const shared = { testTimeout: 60000, fileParallelism: false };

// Starts a temporary Postgres on this computer.
export default defineConfig({
  test: {
    projects: [
      { test: { ...shared, name: "applied", include: [concurrency], env: { DEARLY_SCHEMA: "applied" } } },
      { test: { ...shared, name: "proposed", include: [concurrency], env: { DEARLY_SCHEMA: "proposed" } } },
    ],
  },
});

import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Real model calls against the real development project. Costs a little.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["supabase/ai/**/*.test.ts"], globalSetup: ["supabase/e2e/server.ts"], testTimeout: 240000, hookTimeout: 120000, fileParallelism: false },
});

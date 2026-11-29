import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const database = "supabase/local/**/*.test.ts";

// "applied" is the schema the live project has. "proposed" adds migrations awaiting
// approval. Each runs and reports on its own; see supabase/local/schema.ts.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    projects: [
      { extends: true, test: { name: "unit", include: ["src/**/*.test.ts"] } },
      {
        extends: true,
        test: { name: "applied", include: [database], exclude: ["**/*.proposed.test.ts"], env: { DEARLY_SCHEMA: "applied" } },
      },
      {
        extends: true,
        test: { name: "proposed", include: [database], exclude: ["**/*.applied.test.ts"], env: { DEARLY_SCHEMA: "proposed" } },
      },
    ],
  },
});

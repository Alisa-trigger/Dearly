import { spawn } from "node:child_process";

const PORT = 3123;

export default async function setup() {
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    stdio: "ignore",
    // Vitest sets NODE_ENV=test, in which Next.js ignores .env.local.
    env: { ...process.env, NODE_ENV: "production" },
  });
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      await fetch(`http://localhost:${PORT}/login`);
      return () => void server.kill();
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  server.kill();
  throw new Error("The app did not start. Run pnpm build first.");
}

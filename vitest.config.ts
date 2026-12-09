import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

// Node 25+ ships its own global localStorage, which shadows jsdom's and is undefined
// without --localstorage-file. Turn it off so tests use jsdom's storage on every Node.
const nodeWebStorageOff = process.allowedNodeEnvironmentFlags.has(
  "--no-experimental-webstorage",
)
  ? ["--no-experimental-webstorage"]
  : [];

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    execArgv: nodeWebStorageOff,
    // CI runs on self-hosted runners that share one machine with other jobs. With one
    // worker per core, a busy machine made dozens of tests miss the 5 s default and fail
    // although they pass alone. In CI, use two workers and allow 15 s per test.
    ...(process.env["CI"] ? { maxWorkers: 2, testTimeout: 15_000 } : {}),
    // Starting jsdom costs a few seconds per file, far more than most tests take. Component
    // tests (.tsx) get jsdom; logic tests (.ts) run in Node, and a .ts test that needs the
    // DOM says so with a `// @vitest-environment jsdom` comment on its first line.
    projects: [
      {
        extends: true,
        test: {
          name: "dom",
          environment: "jsdom",
          include: ["src/**/*.{test,spec}.tsx"],
        },
      },
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["src/**/*.{test,spec}.ts"],
        },
      },
    ],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});

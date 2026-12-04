import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { format, resolveConfig } from "prettier";
import { expect, it } from "vitest";

/**
 * ESLint only formats TS/TSX, so stylesheets drifted from Prettier unnoticed. This keeps
 * every stylesheet under src formatted the way `npm run format` writes it.
 */
// Has uncommitted launcher work in the main checkout; formatting it now would conflict.
// Format it, and drop it from this list, when that work lands.
const PENDING = new Set(["src/components/atlas-puppet.css"]);

function stylesheets(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return stylesheets(path);
    return entry.name.endsWith(".css") ? [path] : [];
  });
}

it("keeps every stylesheet formatted with Prettier", async () => {
  const files = stylesheets("src");
  expect(files.length).toBeGreaterThan(20);
  const unformatted: string[] = [];
  for (const file of files) {
    if (PENDING.has(file)) continue;
    const source = readFileSync(join(file), "utf8");
    // The same options the CLI uses: any Prettier config and .editorconfig.
    const options = await resolveConfig(file, { editorconfig: true });
    if ((await format(source, { ...options, filepath: file })) !== source)
      unformatted.push(file);
  }
  expect(unformatted, "run: npx prettier --write <file>").toEqual([]);
});

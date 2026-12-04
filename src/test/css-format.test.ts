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

// Formatting ~25k lines of CSS takes several seconds, past vitest's 5s default.
it(
  "keeps every stylesheet formatted with Prettier",
  { timeout: 60_000 },
  async () => {
    const files = stylesheets("src").filter((file) => !PENDING.has(file));
    expect(files.length).toBeGreaterThan(20);
    const checked = await Promise.all(
      files.map(async (file) => {
        const source = readFileSync(join(file), "utf8");
        // The same options the CLI uses: any Prettier config and .editorconfig.
        const options = await resolveConfig(file, { editorconfig: true });
        const formatted = await format(source, { ...options, filepath: file });
        return formatted === source ? null : file;
      }),
    );
    expect(
      checked.filter((file) => file !== null),
      "run: npx prettier --write <file>",
    ).toEqual([]);
  },
);

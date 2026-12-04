import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * selfhost/db/00-bootstrap.sql grants every public table to anon and authenticated on each
 * setup run, and that grant covers views. A view reads its tables with its owner's rights and
 * skips their RLS, so a view without security_invoker is readable by any visitor (S2, fixed
 * for archy_feedback_totals in 0093). Every public view must end up with security_invoker.
 */
const DIRS = ["drizzle/migrations", "local-backend/supabase/migrations"];

const CREATE =
  /create\s+(?:or\s+replace\s+)?view\s+(?:public\.)?"?(\w+)"?\s*(with\s*\(([^)]*)\))?/gi;
const ALTER =
  /alter\s+view\s+(?:if\s+exists\s+)?(?:public\.)?"?(\w+)"?\s+(set|reset)\s*\(([^)]*)\)/gi;
const DROP = /drop\s+view\s+(?:if\s+exists\s+)?(?:public\.)?"?(\w+)"?/gi;
const invoker = (options: string) =>
  /security_invoker\s*(=\s*(true|on|1)\b|$|,)/i.test(options.trim());

/** Each public view the migrations leave behind, and whether its last change set security_invoker. */
function viewInvokerState(sql: string[]): Map<string, boolean> {
  const views = new Map<string, boolean>();
  for (const text of sql) {
    const events: { at: number; apply: () => void }[] = [];
    for (const m of text.matchAll(CREATE))
      events.push({
        at: m.index,
        // CREATE OR REPLACE VIEW replaces the options: no WITH clause means no security_invoker.
        apply: () => views.set(m[1]!, invoker(m[3] ?? "")),
      });
    for (const m of text.matchAll(ALTER))
      events.push({
        at: m.index,
        apply: () => {
          if (!/security_invoker/i.test(m[3]!)) return;
          views.set(m[1]!, m[2]!.toLowerCase() === "set" && invoker(m[3]!));
        },
      });
    for (const m of text.matchAll(DROP))
      events.push({ at: m.index, apply: () => views.delete(m[1]!) });
    events.sort((a, b) => a.at - b.at).forEach((e) => e.apply());
  }
  return views;
}

const migrations = (dir: string) =>
  readdirSync(dir)
    .filter((f) => /^\d{4}_.+\.sql$/.test(f))
    .sort()
    .map((f) => readFileSync(`${dir}/${f}`, "utf8").replace(/--[^\n]*/g, ""));

describe("public views apply the caller's RLS", () => {
  it.each(DIRS)("every view %s leaves behind has security_invoker", (dir) => {
    const views = viewInvokerState(migrations(dir));
    expect(views.size).toBeGreaterThan(0);
    const exposed = [...views].filter(([, ok]) => !ok).map(([name]) => name);
    expect(exposed).toEqual([]);
  });

  it("reads view options the way PostgreSQL applies them", () => {
    const state = (...sql: string[]) =>
      Object.fromEntries(viewInvokerState(sql));
    expect(state("create view public.a as select 1")).toEqual({ a: false });
    expect(
      state("create view a with (security_invoker = true) as select 1"),
    ).toEqual({ a: true });
    expect(
      state(
        "create view a as select 1; alter view a set (security_invoker = true);",
        "create or replace view public.a as select 2",
      ),
    ).toEqual({ a: false });
    expect(
      state(
        "create view a with (security_invoker) as select 1",
        "alter view a reset (security_invoker)",
      ),
    ).toEqual({ a: false });
    expect(
      state("create view a as select 1", "drop view if exists public.a"),
    ).toEqual({});
  });
});

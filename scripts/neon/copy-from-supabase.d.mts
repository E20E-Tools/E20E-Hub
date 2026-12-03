// Types for copy-from-supabase.mjs (the helpers the tests use).
import type { Sql } from "postgres";

export type Edge = { from: string; to: string };
export function topoOrder(tables: string[], edges: Edge[]): string[];
export function columnPlan(
  sourceCols: string[],
  targetCols: { name: string; generated: boolean }[],
): { copy: string[]; onlySource: string[]; onlyTarget: string[] };
export function storageRequest(
  base: string,
  key: string,
  bucket: string,
  name: string,
): { url: string; headers: Record<string, string> };
export function connect(raw: string | undefined, what: string): Sql;
export function plan(source: Sql, target: Sql): Promise<unknown>;
export function copy(
  source: Sql,
  target: Sql,
  env?: Record<string, string | undefined>,
  options?: { fetchImpl?: typeof fetch },
): Promise<unknown>;

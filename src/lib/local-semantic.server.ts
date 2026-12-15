import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

/** The Vercel build copies the verified model beside the serverless entry point. */
export function localSemanticUrl() {
  const configured = process.env["EA_LOCAL_SEMANTIC"];
  if (configured?.startsWith("file:")) return configured;
  const bundled = resolve(
    process.env["LAMBDA_TASK_ROOT"] || process.cwd(),
    "semantic",
    "semantic.mjs",
  );
  return existsSync(bundled) ? pathToFileURL(bundled).href : undefined;
}

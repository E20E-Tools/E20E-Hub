import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { CodeMap } from "./code-map.shared";

type Guarded = import("./admin-guard.server").GuardContext;

/**
 * The code map (diagrams/code-map.json, rebuilt daily by .github/workflows/code-map.yml),
 * for admins only. The file is imported inside the handler, so it is bundled with the
 * server only and never shipped as a public asset.
 */
export const getCodeMap = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<CodeMap> => {
    await (
      await import("./admin-guard.server")
    ).requireAdmin(context as Guarded);
    const file = await import("../../diagrams/code-map.json");
    return (file.default ?? file) as CodeMap;
  });

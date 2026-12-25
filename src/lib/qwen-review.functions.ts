import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const requestQwen = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: number[]) => data)
  .handler(async ({ context, data }) => {
    const { requireAdmin } = await import("./admin-guard.server");
    await requireAdmin(context);
    const { runReview } = await import("./qwen.server.mjs");
    const { getRequest } = await import("@tanstack/react-start/server");
    return runReview(data, context.userId, getRequest().headers.get("x-vercel-oidc-token") ?? undefined);
  });

export const archiCall = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: {action:string,payload:any,uid?:string}) => data)
  .handler(async ({ context, data }) => {
    const {action,payload,uid}=data
    const {record}=await import("./archi.server.mjs")
    if(action==="admin"||action==="set"){
    const { requireAdmin } = await import("./admin-guard.server");
    await requireAdmin(context);

      return record(action,payload)
    }
    if(!uid||uid!==context.userId||!["load","save"].includes(action))throw Error("Invalid action")
    return record(action,payload,context.userId)
  });

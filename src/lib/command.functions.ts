import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { changeSchema, signals } from "./command.shared";
import { privacySignalInHeaders } from "./journey.shared";
export const commandData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await (await import("./admin-guard.server")).requireAdmin(context);
    return (await import("./command.server")).loadCenter();
  });
export const commandTimeline = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((x: unknown) => z.string().uuid().parse(x))
  .handler(async ({ context, data }) => {
    await (await import("./admin-guard.server")).requireAdmin(context);
    return (await import("./command.server")).historyFor(data);
  });
export const commandSave = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((x: unknown) => changeSchema.parse(x))
  .handler(async ({ context, data }) => {
    await (await import("./admin-guard.server")).requireAdmin(context);
    await (await import("./command.server")).updateCase(data, context);
    return true;
  });
export const commandProbe = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await (await import("./admin-guard.server")).requireAdmin(context);
    return (await import("./command-probe.server")).probe();
  });
export const metricSignal = createServerFn({ method: "POST" })
  .inputValidator((x: unknown) =>
    z
      .object({
        event: z.enum(signals),
        source: z.enum([
          "Direct",
          "Search",
          "Social",
          "Partner",
          "Campaign",
          "Referral",
          "Internal",
        ]),
      })
      .parse(x),
  )
  .handler(async ({ data }) => {
    const request = (await import("@tanstack/react-start/server")).getRequest();
    const site = request.headers.get("sec-fetch-site");
    if (
      (site && site !== "same-origin") ||
      privacySignalInHeaders(request.headers)
    )
      return false;
    const { clientIp, consumeLimits } = await import("./rate-limit.server");
    if (
      !(await consumeLimits([
        {
          bucket: "aggregate:signal",
          subject: clientIp(request),
          limit: 60,
          windowSeconds: 600,
        },
      ]))
    )
      return false;
    await (
      await import("./command.server")
    ).recordSignal(data.event, data.source, request.headers);
    return true;
  });

/**
 * Server entry of the Neon build (EAHUB_BACKEND=neon; vite.config.ts points TanStack Start
 * here instead of src/server.ts). It answers the adapter's /api/selfhost/* routes and hands
 * every other request to the unchanged app entry, src/server.ts.
 */
import { neonFetch, selfhostResponse } from "./register";
import app from "../../server";

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const own = await neonFetch(request);
    if (own) return own;
    return selfhostResponse(await app.fetch(request, env, ctx));
  },
};

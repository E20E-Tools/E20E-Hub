import { expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (config: unknown) => config }));
import { Route } from "@/routes/api/public/footer";

it("does not publish footer settings while data sharing is suspended", async () => {
  const route = Route as unknown as { server: { handlers: { GET: () => Response } } };
  const response = route.server.handlers.GET();
  expect(response.status).toBe(410);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(await response.json()).toEqual({ available: false });
});

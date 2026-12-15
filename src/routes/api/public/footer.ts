import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/footer")({
  server: {
    handlers: {
      GET: () => Response.json({ available: false }, {
        status: 410,
        headers: { "Cache-Control": "no-store" },
      }),
    },
  },
});

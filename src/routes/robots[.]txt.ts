import { createFileRoute } from "@tanstack/react-router";
import { robotsText } from "@/lib/seo";

function robotsResponse(body: string | null) {
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () => robotsResponse(robotsText()),
      HEAD: () => robotsResponse(null),
    },
  },
});

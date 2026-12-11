import { createFileRoute } from "@tanstack/react-router";
import { handleNoctisBibleApiRequest } from "@/lib/noctis-bible-api.server";

export const Route = createFileRoute("/api/bible/$")({
  server: {
    handlers: {
      GET: ({ request, params }) => handleNoctisBibleApiRequest(request, params._splat ?? ""),
      POST: ({ request, params }) => handleNoctisBibleApiRequest(request, params._splat ?? ""),
      DELETE: ({ request, params }) => handleNoctisBibleApiRequest(request, params._splat ?? ""),
      OPTIONS: ({ request, params }) => handleNoctisBibleApiRequest(request, params._splat ?? ""),
    },
  },
});

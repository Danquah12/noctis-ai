import { createFileRoute } from "@tanstack/react-router";
import { handleNoctisScienceApiRequest } from "@/lib/noctis-science-api.server";

export const Route = createFileRoute("/api/science/$")({
  server: {
    handlers: {
      GET: ({ request, params }) => handleNoctisScienceApiRequest(request, params._splat ?? ""),
      POST: ({ request, params }) => handleNoctisScienceApiRequest(request, params._splat ?? ""),
      DELETE: ({ request, params }) => handleNoctisScienceApiRequest(request, params._splat ?? ""),
      OPTIONS: ({ request, params }) => handleNoctisScienceApiRequest(request, params._splat ?? ""),
    },
  },
});

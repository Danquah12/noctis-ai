import { createFileRoute } from "@tanstack/react-router";
import { handleNoctisSweApiRequest } from "@/lib/noctis-swe-api.server";

export const Route = createFileRoute("/api/swe/$")({
  server: {
    handlers: {
      GET: ({ request, params }) => handleNoctisSweApiRequest(request, params._splat ?? ""),
      POST: ({ request, params }) => handleNoctisSweApiRequest(request, params._splat ?? ""),
      DELETE: ({ request, params }) => handleNoctisSweApiRequest(request, params._splat ?? ""),
      OPTIONS: ({ request, params }) => handleNoctisSweApiRequest(request, params._splat ?? ""),
    },
  },
});

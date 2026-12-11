import { createFileRoute } from "@tanstack/react-router";
import { handleNoctisClinicalApiRequest } from "@/lib/noctis-clinical-api.server";

export const Route = createFileRoute("/api/clinical/$")({
  server: {
    handlers: {
      GET: ({ request, params }) => handleNoctisClinicalApiRequest(request, params._splat ?? ""),
      POST: ({ request, params }) => handleNoctisClinicalApiRequest(request, params._splat ?? ""),
      DELETE: ({ request, params }) => handleNoctisClinicalApiRequest(request, params._splat ?? ""),
      OPTIONS: ({ request, params }) => handleNoctisClinicalApiRequest(request, params._splat ?? ""),
    },
  },
});

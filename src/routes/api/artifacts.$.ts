import { createFileRoute } from "@tanstack/react-router";
import { handleNoctisArtifactsRequest } from "@/lib/noctis-artifact-api.server";

export const Route = createFileRoute("/api/artifacts/$")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleNoctisArtifactsRequest(request),
      GET: async ({ request }) => handleNoctisArtifactsRequest(request),
      POST: async ({ request }) => handleNoctisArtifactsRequest(request),
      PATCH: async ({ request }) => handleNoctisArtifactsRequest(request),
      DELETE: async ({ request }) => handleNoctisArtifactsRequest(request),
    },
  },
});

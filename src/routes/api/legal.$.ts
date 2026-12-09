import { createFileRoute } from "@tanstack/react-router";
import { handleNoctisLegalApiRequest } from "@/lib/noctis-legal-api.server";

export const Route = createFileRoute("/api/legal/$")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => handleNoctisLegalApiRequest(request),
      GET: async ({ request }) => handleNoctisLegalApiRequest(request),
      POST: async ({ request }) => handleNoctisLegalApiRequest(request),
      PATCH: async ({ request }) => handleNoctisLegalApiRequest(request),
      DELETE: async ({ request }) => handleNoctisLegalApiRequest(request),
    },
  },
});

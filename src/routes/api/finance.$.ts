import { createFileRoute } from "@tanstack/react-router";
import { handleNoctisFinanceApiRequest } from "@/lib/noctis-finance-api.server";

export const Route = createFileRoute("/api/finance/$")({
  server: {
    handlers: {
      GET: ({ request, params }) => handleNoctisFinanceApiRequest(request, params._splat ?? ""),
      POST: ({ request, params }) => handleNoctisFinanceApiRequest(request, params._splat ?? ""),
      DELETE: ({ request, params }) => handleNoctisFinanceApiRequest(request, params._splat ?? ""),
      OPTIONS: ({ request, params }) => handleNoctisFinanceApiRequest(request, params._splat ?? ""),
    },
  },
});

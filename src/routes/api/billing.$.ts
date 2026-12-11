import { createFileRoute } from "@tanstack/react-router";
import { handleNoctisBillingRequest } from "@/lib/noctis-billing-api.server";

export const Route = createFileRoute("/api/billing/$")({
  server: {
    handlers: {
      OPTIONS: async ({ request, params }) => handleNoctisBillingRequest(request, params._splat || ""),
      GET: async ({ request, params }) => handleNoctisBillingRequest(request, params._splat || ""),
      POST: async ({ request, params }) => handleNoctisBillingRequest(request, params._splat || ""),
      DELETE: async ({ request, params }) => handleNoctisBillingRequest(request, params._splat || ""),
    },
  },
});

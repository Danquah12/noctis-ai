import { createFileRoute } from "@tanstack/react-router";
import { handleNoctisCyberApiRequest } from "@/lib/noctis-cyber-api.server";

export const Route = createFileRoute("/api/cyber/$")({
  server: {
    handlers: {
      GET: ({ request, params }) => handleNoctisCyberApiRequest(request, params._splat ?? ""),
      POST: ({ request, params }) => handleNoctisCyberApiRequest(request, params._splat ?? ""),
      DELETE: ({ request, params }) => handleNoctisCyberApiRequest(request, params._splat ?? ""),
      OPTIONS: ({ request, params }) => handleNoctisCyberApiRequest(request, params._splat ?? ""),
    },
  },
});

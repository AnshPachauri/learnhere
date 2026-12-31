import { apiRoute } from "../../../server/http/api-route";
import { checkHealth } from "../../../server/services/check-health";

export const dynamic = "force-dynamic";

async function showHealth(): Promise<Response> {
  const health = await checkHealth();
  return Response.json(health, {
    status: health.status === "ok" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = apiRoute("/api/health", {
  GET: showHealth,
});

import { unstable_rethrow } from "next/navigation";
import { ApiError } from "../../shared/api-error";
import { errorCodes } from "../../shared/error-codes";
import { logUnexpectedError } from "./log-unexpected-error";

const methods = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"] as const;

type Method = (typeof methods)[number];
type Handler = (request: Request) => Response | Promise<Response>;

function withRequestId(response: Response, requestId: string): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Request-Id", requestId);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function errorResponse(error: ApiError, requestId: string): Response {
  const { status, message } = errorCodes[error.code];
  const body = { error: { code: error.code, message, details: error.details, requestId } };
  return withRequestId(Response.json(body, { status }), requestId);
}

export function apiRoute(
  route: string,
  handlers: Partial<Record<Method, Handler>>,
): Record<Method, Handler> {
  const available: Partial<Record<Method, Handler>> = {
    ...(handlers.GET && { HEAD: handlers.GET }),
    OPTIONS: () => new Response(null, { status: 204, headers: { Allow: allow } }),
    ...handlers,
  };
  const allow = methods.filter((method) => available[method]).join(", ");

  function wrap(method: Method): Handler {
    const handler = available[method];
    return async (request) => {
      const requestId = crypto.randomUUID();
      if (!handler) {
        const refusal = errorResponse(new ApiError("METHOD_NOT_ALLOWED"), requestId);
        refusal.headers.set("Allow", allow);
        return refusal;
      }
      try {
        return withRequestId(await handler(request), requestId);
      } catch (error) {
        unstable_rethrow(error);
        if (error instanceof ApiError) return errorResponse(error, requestId);
        logUnexpectedError(error, { requestId, method, route });
        return errorResponse(new ApiError("INTERNAL_ERROR"), requestId);
      }
    };
  }

  return {
    GET: wrap("GET"),
    HEAD: wrap("HEAD"),
    POST: wrap("POST"),
    PUT: wrap("PUT"),
    PATCH: wrap("PATCH"),
    DELETE: wrap("DELETE"),
    OPTIONS: wrap("OPTIONS"),
  };
}

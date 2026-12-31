import { expect, test } from "vitest";
import * as route from "./route";

const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = route;

test.each(Object.entries({ GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS }))(
  "%s on an unknown API path says ROUTE_NOT_FOUND, with the same request ID in the body and header",
  async (method, handler) => {
    const response = await handler(new Request("http://localhost/api/nope", { method }));
    const { error } = await response.json();

    expect(response.status).toBe(404);
    expect(error).toMatchObject({ code: "ROUTE_NOT_FOUND", details: {} });
    expect(error.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(response.headers.get("X-Request-Id")).toBe(error.requestId);
  },
);

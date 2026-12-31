import { notFound, redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ApiError } from "../../shared/api-error";
import { apiRoute } from "./api-route";

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const printed: unknown[][] = [];

const request = (method = "GET", headers: HeadersInit = {}) =>
  new Request("http://localhost/api/things/42?email=marker-query", { method, headers });

beforeEach(() => {
  printed.length = 0;
  for (const level of ["log", "info", "warn", "error"] as const) {
    vi.spyOn(console, level).mockImplementation((...parts: unknown[]) => {
      printed.push(parts);
    });
  }
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("apiRoute", () => {
  test("passes the answer through and adds a new request ID each time", async () => {
    const { GET } = apiRoute("/api/things", {
      GET: () =>
        Response.json({ ok: true }, { status: 201, headers: { "Cache-Control": "no-store" } }),
    });
    const [first, second] = [await GET(request()), await GET(request())];

    expect(first.status).toBe(201);
    expect(await first.json()).toEqual({ ok: true });
    expect(first.headers.get("cache-control")).toBe("no-store");
    expect(first.headers.get("x-request-id")).toMatch(uuid);
    expect(second.headers.get("x-request-id")).not.toBe(first.headers.get("x-request-id"));
  });

  test("adds the ID to a response whose headers cannot be changed, and keeps every cookie", async () => {
    const { GET, POST } = apiRoute("/api/things", {
      GET: () => Response.redirect("http://localhost/elsewhere"),
      POST: () => {
        const headers = new Headers();
        headers.append("Set-Cookie", "a=1");
        headers.append("Set-Cookie", "b=2");
        return new Response(null, { status: 204, headers });
      },
    });
    const redirected = await GET(request());

    expect(redirected.status).toBe(302);
    expect(redirected.headers.get("x-request-id")).toMatch(uuid);
    expect((await POST(request("POST"))).headers.getSetCookie()).toEqual(["a=1", "b=2"]);
  });

  test("ignores a request ID sent by the browser", async () => {
    const { GET } = apiRoute("/api/things", { GET: () => new Response() });
    const response = await GET(request("GET", { "X-Request-Id": "chosen-by-browser" }));

    expect(response.headers.get("x-request-id")).toMatch(uuid);
  });

  test("turns a typed error into its response and does not log it", async () => {
    const { GET } = apiRoute("/api/things", {
      GET: () => {
        throw new ApiError("ROUTE_NOT_FOUND");
      },
    });
    const response = await GET(request());

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: {
        code: "ROUTE_NOT_FOUND",
        message: expect.any(String),
        details: {},
        requestId: response.headers.get("x-request-id"),
      },
    });
    expect(printed).toEqual([]);
  });

  test.each([
    ["an error", () => new Error("marker-secret")],
    ["a string", () => "marker-secret"],
    ["nothing", () => undefined],
  ])(
    "turns %s thrown by a route into a generic 500 with the ID that is in the log",
    async (_case, make) => {
      const { POST } = apiRoute("/api/things/[id]", {
        POST: async () => {
          throw make();
        },
      });
      const response = await POST(request("POST", { Cookie: "marker-cookie" }));
      const body = await response.text();
      const requestId = response.headers.get("x-request-id");

      expect(response.status).toBe(500);
      expect(JSON.parse(body).error).toMatchObject({
        code: "INTERNAL_ERROR",
        details: {},
        requestId,
      });
      expect(printed).toHaveLength(1);
      expect(JSON.parse(String(printed[0]?.[0]))).toMatchObject({
        requestId,
        method: "POST",
        route: "/api/things/[id]",
      });
      expect(body + JSON.stringify(printed)).not.toMatch(/marker|things\/42/);
    },
  );

  test("answers a method the route does not have with 405 and the methods it has", async () => {
    const route = apiRoute("/api/things", { GET: () => new Response() });

    for (const method of ["POST", "PUT", "PATCH", "DELETE"] as const) {
      const response = await route[method](request(method));
      expect(response.status).toBe(405);
      expect(response.headers.get("allow")).toBe("GET, HEAD, OPTIONS");
      expect((await response.json()).error.code).toBe("METHOD_NOT_ALLOWED");
    }
  });

  test("answers HEAD like GET, and OPTIONS with the methods it has", async () => {
    const route = apiRoute("/api/things", { GET: () => new Response(null, { status: 203 }) });
    const options = await route.OPTIONS(request("OPTIONS"));

    expect((await route.HEAD(request("HEAD"))).status).toBe(203);
    expect(options.status).toBe(204);
    expect(options.headers.get("allow")).toBe("GET, HEAD, OPTIONS");
  });

  test.each([
    ["redirect()", () => redirect("/login"), "NEXT_REDIRECT"],
    ["notFound()", () => notFound(), "NEXT_HTTP_ERROR_FALLBACK;404"],
  ])("lets %s from Next.js through without logging it", async (_case, navigate, digest) => {
    const { GET } = apiRoute("/api/things", { GET: async () => navigate() });

    await expect(GET(request())).rejects.toMatchObject({ digest: expect.stringContaining(digest) });
    expect(printed).toEqual([]);
  });
});

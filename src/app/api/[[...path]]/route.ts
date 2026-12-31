import { apiRoute } from "../../../server/http/api-route";
import { ApiError } from "../../../shared/api-error";

function refuse(): never {
  throw new ApiError("ROUTE_NOT_FOUND");
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = apiRoute("/api/[[...path]]", {
  GET: refuse,
  HEAD: refuse,
  POST: refuse,
  PUT: refuse,
  PATCH: refuse,
  DELETE: refuse,
  OPTIONS: refuse,
});

export const errorCodes = {
  ROUTE_NOT_FOUND: { status: 404, message: "There is nothing at this address." },
  METHOD_NOT_ALLOWED: { status: 405, message: "This address does not accept that method." },
  INTERNAL_ERROR: { status: 500, message: "Something went wrong. Please try again." },
} as const;

export type ErrorCode = keyof typeof errorCodes;

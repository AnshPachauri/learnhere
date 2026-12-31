import { safeErrorCode } from "./safe-error-code";

export function describeDatabaseErrorCode(error: unknown): string {
  const code = safeErrorCode(error);
  return code ? ` (${code})` : "";
}

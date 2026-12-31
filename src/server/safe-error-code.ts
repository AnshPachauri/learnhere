const safeCode = /^[A-Z0-9_.]{1,60}$/;

export function safeErrorCode(error: unknown): string | undefined {
  const code = error instanceof Error && "code" in error ? error.code : undefined;
  return typeof code === "string" && safeCode.test(code) ? code : undefined;
}

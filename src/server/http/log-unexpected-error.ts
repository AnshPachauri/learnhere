import { isLocalDevelopment } from "../env";
import { safeErrorCode } from "../safe-error-code";

type Where = { requestId: string; method: string; route: string };

const safeType = /^[A-Za-z]{1,60}$/;
const mostCauses = 10;

function describe(error: unknown) {
  if (!(error instanceof Error)) return { type: typeof error };
  return { type: safeType.test(error.name) ? error.name : "Error", code: safeErrorCode(error) };
}

function directCauses(error: unknown): unknown[] {
  if (!(error instanceof Error)) return [];
  const grouped: unknown[] = error instanceof AggregateError ? error.errors : [];
  return error.cause === undefined ? grouped : [error.cause, ...grouped];
}

function allCauses(error: unknown): unknown[] {
  const found = new Set<unknown>([error]);
  for (const current of found) {
    for (const cause of directCauses(current)) {
      if (found.size <= mostCauses) found.add(cause);
    }
  }
  return [...found].slice(1);
}

function placesInProject(error: unknown): string[] {
  if (!(error instanceof Error) || !error.stack) return [];
  const messageStart = error.stack.indexOf(error.message);
  if (messageStart === -1) return [];
  const root = `${process.cwd()}/`;

  return error.stack
    .slice(messageStart + error.message.length)
    .split("\n")
    .flatMap((line) => {
      const pathStart = line.indexOf(root);
      if (pathStart === -1) return [];
      const place = /^.+:\d{1,7}:\d{1,7}(?=\)?$)/.exec(line.slice(pathStart + root.length));
      return place ? [place[0]] : [];
    });
}

export function logUnexpectedError(error: unknown, where: Where): void {
  console.error(
    JSON.stringify({
      event: "unexpected_error",
      ...where,
      ...describe(error),
      causes: allCauses(error).map(describe),
      at: placesInProject(error),
    }),
  );
  if (isLocalDevelopment()) console.error(error);
}

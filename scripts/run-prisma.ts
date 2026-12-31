import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { z } from "zod";
import { hideSecrets } from "./hide-secrets.ts";

const run = promisify(execFile);
const failureSchema = z.object({
  error: z.object({ summary: z.string(), why: z.string().default("") }),
});

function readableFailure(text: string): string {
  try {
    const { summary, why } = failureSchema.parse(JSON.parse(text)).error;
    return `${summary}. ${why}`;
  } catch {
    return text;
  }
}

function outputOf(error: unknown): string {
  if (!(error instanceof Error)) return "";
  if (!("stdout" in error && "stderr" in error)) return error.message;
  return `${readableFailure(String(error.stdout))}${error.stderr}`.trim();
}

export async function runPrisma(url: string, input: string[]): Promise<string> {
  const env = { ...process.env, DATABASE_URL: url, DO_NOT_TRACK: "1" };
  try {
    return (await run("npx", ["--no-install", "prisma", ...input, "--no-interactive"], { env }))
      .stdout;
  } catch (error) {
    throw new Error(hideSecrets(outputOf(error), url));
  }
}

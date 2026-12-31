import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z
    .string({ error: "is missing" })
    .trim()
    .min(1, { error: "is empty", abort: true })
    .regex(/^postgres(ql)?:\/\//, {
      error: "must start with postgresql:// or postgres://",
      abort: true,
    })
    .refine((url) => URL.canParse(url), { error: "is not a valid URL", abort: true })
    .refine((url) => new URL(url).hostname !== "", { error: "has no host" }),
});

export type Env = z.infer<typeof envSchema>;

export class InvalidEnvError extends Error {
  constructor(problems: string[]) {
    const list = problems.map((problem) => `- ${problem}`).join("\n");
    super(`The app cannot start. Fix these environment variables:\n${list}`);
    this.name = "InvalidEnvError";
  }
}

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (result.success) return result.data;
  throw new InvalidEnvError(
    result.error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`),
  );
}

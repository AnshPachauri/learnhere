import type { Client } from "pg";
import { z } from "zod";
import { connect } from "./connect.ts";

const inputSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(
      z.email({ error: "This is not a valid email" }).max(254, { error: "The email is too long" }),
    ),
  name: z
    .string()
    .trim()
    .min(1, { error: "The name is empty" })
    .max(100, { error: "The name is longer than 100 characters" }),
  promote: z.boolean(),
});

export type AdminInput = z.infer<typeof inputSchema>;

export function parseAdmin(input: AdminInput): AdminInput {
  const result = inputSchema.safeParse(input);
  if (result.success) return result.data;
  throw new Error(result.error.issues.map(({ message }) => message).join("\n"));
}

export function alreadyAdmin(email: string): string {
  return `${email} is already an admin. Nothing was changed.`;
}

export function needsPromote(email: string): string {
  return `${email} exists as a USER. To make them an admin, run it again with --promote.`;
}

async function saveAdmin(client: Client, { email, name, promote }: AdminInput): Promise<string> {
  const added = await client.query(
    "INSERT INTO users (email, name, role) VALUES ($1, $2, 'ADMIN') ON CONFLICT (email) DO NOTHING",
    [email, name],
  );
  if (added.rowCount === 1) return `${email} was added as an admin.`;

  if (promote) {
    const promoted = await client.query(
      "UPDATE users SET role = 'ADMIN' WHERE email = $1 AND role = 'USER'",
      [email],
    );
    if (promoted.rowCount === 1) return `${email} was a USER and is now an admin.`;
  }

  const found = await client.query("SELECT 1 FROM users WHERE email = $1 AND role = 'ADMIN'", [
    email,
  ]);
  if (found.rowCount === 1) return alreadyAdmin(email);
  throw new Error(needsPromote(email));
}

function loginAdvice(email: string): string {
  const advice = [
    "This must exactly match the address shown in the person's Google account.",
    "Gmail ignores dots, but our check does not.",
  ];
  if (!email.endsWith("@gmail.com")) {
    advice.push(
      "Warning: this is not a Gmail address. It only works if it is a Google Workspace account.",
    );
  }
  return advice.join("\n");
}

export async function addAdmin(url: string, input: AdminInput): Promise<string> {
  const admin = parseAdmin(input);
  const client = await connect(url);
  try {
    return `${await saveAdmin(client, admin)}\n${loginAdvice(admin.email)}`;
  } finally {
    await client.end();
  }
}

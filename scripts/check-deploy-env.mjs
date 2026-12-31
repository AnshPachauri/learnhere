import { InvalidEnvError, parseEnv } from "../src/server/parse-env.ts";
import { databaseNameFor } from "./neon-database.ts";

const thisComputer = ["localhost", "127.0.0.1", "[::1]"];

function findEnvironmentProblem(environment, pathname) {
  if (!environment) {
    return 'VERCEL_ENV is missing. In Vercel, turn on "Automatically expose System Environment Variables"';
  }
  if (!["preview", "production"].includes(environment)) return "VERCEL_ENV must be preview or production";
  const database = databaseNameFor(environment);
  return pathname === `/${database}` ? null : `DATABASE_URL must use the database ${database} for ${environment}`;
}

function checkForDeployment({ DATABASE_URL }) {
  const { hostname, pathname, searchParams } = new URL(DATABASE_URL);
  const problems = [];
  if (thisComputer.includes(hostname)) problems.push("DATABASE_URL points to this computer");
  if (searchParams.getAll("sslmode").join() !== "verify-full") {
    problems.push("DATABASE_URL must contain sslmode=verify-full, once");
  }
  const environmentProblem = findEnvironmentProblem(process.env.VERCEL_ENV, pathname);
  if (environmentProblem) problems.push(environmentProblem);
  if (problems.length) throw new InvalidEnvError(problems);
}

try {
  checkForDeployment(parseEnv(process.env));
} catch (error) {
  if (!(error instanceof InvalidEnvError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}

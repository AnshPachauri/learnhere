import { InvalidEnvError, parseEnv } from "../src/server/parse-env.ts";

const thisComputer = ["localhost", "127.0.0.1", "[::1]"];

function checkForDeployment({ DATABASE_URL }) {
  const { hostname, searchParams } = new URL(DATABASE_URL);
  const problems = [];
  if (thisComputer.includes(hostname)) problems.push("DATABASE_URL points to this computer");
  if (searchParams.getAll("sslmode").join() !== "verify-full") {
    problems.push("DATABASE_URL must contain sslmode=verify-full, once");
  }
  if (problems.length) throw new InvalidEnvError(problems);
}

try {
  checkForDeployment(parseEnv(process.env));
} catch (error) {
  if (!(error instanceof InvalidEnvError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}

const environments = ["preview", "production"] as const;
const allowedParameters = ["sslmode", "channel_binding"];

export type NeonEnvironment = (typeof environments)[number];

export function parseEnvironment(value: string | undefined): NeonEnvironment {
  const environment = environments.find((name) => name === value);
  if (environment) return environment;
  throw new Error("Say which environment first: preview or production.");
}

export function databaseNameFor(environment: NeonEnvironment): string {
  return `learnhere_${environment}`;
}

function findProblem(url: string, environment: NeonEnvironment): string | undefined {
  if (!URL.canParse(url)) return "This is not a valid address.";
  const { protocol, hostname, port, pathname, searchParams } = new URL(url);
  const database = databaseNameFor(environment);

  if (!["postgres:", "postgresql:"].includes(protocol)) {
    return "The address must start with postgresql://.";
  }
  if (!hostname.endsWith(".neon.tech")) return "The host must end with .neon.tech.";
  if (hostname.split(".")[0]?.endsWith("-pooler")) {
    return "This is the pooled string. Turn off Connection pooling in Neon and copy the direct one.";
  }
  if (!["", "5432"].includes(port)) return "The port must be 5432.";
  if (pathname !== `/${database}`) return `The database must be ${database} for ${environment}.`;
  if (searchParams.getAll("sslmode").join() !== "verify-full") {
    return "The string must contain sslmode=verify-full, once.";
  }
  if (!["", "require"].includes(searchParams.getAll("channel_binding").join())) {
    return "channel_binding may only be require, once.";
  }
  if ([...searchParams.keys()].some((name) => !allowedParameters.includes(name))) {
    return "Only the parameters sslmode and channel_binding are allowed.";
  }
  return undefined;
}

export function assertNeonDatabase(url: string, environment: NeonEnvironment): void {
  const problem = findProblem(url, environment);
  if (problem) throw new Error(`${problem} Nothing was connected or changed.`);
}

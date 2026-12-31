import { existsSync } from "node:fs";
import { defineConfig as ormConfig } from "@prisma/orm-postgres/config";
import { definePrismaConfig } from "prisma/config";

const localEnvFile = ".env.local";
if (existsSync(localEnvFile)) process.loadEnvFile(localEnvFile);

export default definePrismaConfig({
  orm: ormConfig({
    contract: "./src/server/prisma/contract.prisma",
    db: { connection: process.env.DATABASE_URL },
  }),
});

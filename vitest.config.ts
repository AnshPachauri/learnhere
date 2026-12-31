import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { testDatabaseUrl } from "./tests/helpers/test-database.ts";

export default defineConfig({
  resolve: {
    alias: {
      "server-only": fileURLToPath(
        new URL("node_modules/next/dist/compiled/server-only/empty.js", import.meta.url),
      ),
    },
  },
  test: {
    include: [
      "src/**/*.test.{ts,tsx}",
      "tests/helpers/**/*.test.ts",
      "tests/database/**/*.test.ts",
    ],
    env: { DATABASE_URL: testDatabaseUrl },
    globalSetup: ["tests/helpers/require-database.ts"],
  },
});

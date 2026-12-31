import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";
import apiRoute from "./eslint-rules/api-route.mjs";
import layers from "./eslint-rules/layers.mjs";

const useGetEnv = "Use getEnv() from src/server/env.ts, on the server only.";

export default defineConfig([
  globalIgnores([
    ".next/**",
    "out/**",
    "coverage/**",
    "next-env.d.ts",
    "src/server/prisma/contract.d.ts",
    "migrations/snapshots/**/contract.d.ts",
  ]),
  { linterOptions: { noInlineConfig: true } },
  ...nextVitals,
  ...nextTypescript,
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
    },
  },
  {
    files: ["src/**/*.{js,jsx,mjs,cjs,mts,cts}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Program",
          message: "Name this file .ts or .tsx, so that every project rule applies to it.",
        },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/server/env.ts", "src/instrumentation.ts"],
    rules: {
      "no-restricted-properties": [
        "error",
        { object: "process", property: "env", message: useGetEnv },
        { object: "globalThis", property: "process", message: useGetEnv },
        { object: "global", property: "process", message: useGetEnv },
      ],
      "no-restricted-imports": [
        "error",
        { name: "node:process", message: useGetEnv },
        { name: "process", message: useGetEnv },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}"],
    plugins: { learnhere: { rules: { layers, "api-route": apiRoute } } },
    rules: { "learnhere/layers": "error" },
  },
  {
    files: ["src/app/**/route.{ts,tsx}"],
    rules: { "learnhere/api-route": "error" },
  },
]);

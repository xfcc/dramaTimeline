import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  { settings: { next: { rootDir: "web/" } } },
  ...nextTs,
  globalIgnores([
    // Default ignores of eslint-config-next:
    "web/.next/**",
    ".cache/**",
    "web/out/**",
    "build/**",
    "web/next-env.d.ts",
    "admin/**",
  ]),
]);

export default eslintConfig;

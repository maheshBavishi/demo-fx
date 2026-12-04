import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-*/**", // per-mode build directories (scripts/build-mode.mjs)
    "out/**",
    "build/**",
    "next-env.d.ts",
    // prebuilt static files (captured assets, the F-logo scene bundle) and test output
    "public/**",
    // owner-supplied artwork sources (rendered to images by scripts/build-hero-background.mjs)
    "design/**",
    "test-results/**",
    "playwright-report/**",
  ]),
]);

export default eslintConfig;

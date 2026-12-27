import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import security from "eslint-plugin-security";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  security.configs.recommended,
  {
    rules: {
      // Flags every obj[key]; too noisy to act on.
      "security/detect-object-injection": "off",
      // Primitives split their own props from the rest they forward to the DOM element.
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { ignoreRestSiblings: true },
      ],
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-script-url": "error",
      // oEmbed HTML must not reach the DOM unreviewed; disable per line with a reason.
      "react/no-danger": "error",
      // Affiliate "Buy" links open new tabs.
      "react/jsx-no-target-blank": ["error", { enforceDynamicLinks: "always" }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Vendored MediaPipe runtime copied by scripts/copy-face-finder.mjs.
    "public/face-finder/**",
    "playwright-report/**",
    "test-results/**",
    ".open-next/**",
    ".wrangler/**",
    "lib/api/schema.d.ts",
  ]),
]);

export default eslintConfig;

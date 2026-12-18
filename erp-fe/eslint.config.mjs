import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Ratcheted to errors: no `any`, and no synchronous setState inside effects
    // (use useQuery/useLoader, or useAsyncEffect for optimistic local state).
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": ["error", { caughtErrors: "none", argsIgnorePattern: "^_", varsIgnorePattern: "^_", destructuredArrayIgnorePattern: "^_" }],
      "react-hooks/set-state-in-effect": "error",
      "react-hooks/exhaustive-deps": ["warn", { additionalHooks: "useAsyncEffect" }],
    },
  },
  {
    // Vendored shadcn/ui components are kept as generated upstream
    files: ["components/ui/**"],
    rules: { "react-hooks/purity": "off", "react-hooks/refs": "off", "react-hooks/set-state-in-effect": "off", "@typescript-eslint/no-explicit-any": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "coverage/**",
    "types/api.generated.ts",
  ]),
]);

export default eslintConfig;

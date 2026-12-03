import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"
import stylistic from "@stylistic/eslint-plugin"

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    plugins: { "@stylistic": stylistic },
    rules: {
      // No semicolons (AGENTS.md); ESLint keeps the ones ASI needs.
      "@stylistic/semi": ["error", "never"],
      // Members of TS interfaces and type literals: no `;` either, one per line.
      "@stylistic/member-delimiter-style": [
        "error",
        { multiline: { delimiter: "none" }, singleline: { delimiter: "comma", requireLast: false } },
      ],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      // No `void` before a call to mark a promise as ignored: call it plainly (AGENTS.md).
      "no-void": "error",
      // async/await over promise chains (AGENTS.md). `.catch` isn't listed: Zod schemas use it too.
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.property.name=/^(then|finally)$/]",
          message: "Use async/await instead of a promise chain (in an effect: declare an async function and call it).",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
])

export default eslintConfig

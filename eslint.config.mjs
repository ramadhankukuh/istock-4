import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Larang deep import ke modul lain; antar modul wajib lewat barrel index.ts.
const modulesGuard = {
  rules: {
    "no-cross-module-deep-import": {
      meta: {
        type: "problem",
        docs: {
          description:
            "Larang deep import ke modul lain; antar modul wajib lewat barrel index.ts",
        },
        schema: [],
        messages: {
          deep:
            "Deep import ke modul '{{target}}' dari modul '{{source}}' dilarang. Gunakan barrel @/modules/{{target}} (index.ts) atau pindahkan kode ke shared (components/lib/hooks/types).",
        },
      },
      create(context) {
        return {
          ImportDeclaration(node) {
            const source = node.source.value;
            if (typeof source !== "string") return;
            const match = /^@\/modules\/([a-z0-9-]+)\/(.+)$/.exec(source);
            if (!match) return;
            const target = match[1];
            const filePath = String(
              context.physicalFilename ?? context.filename,
            ).replace(/\\/g, "/");
            const self = /\/src\/modules\/([a-z0-9-]+)\//.exec(filePath);
            if (!self) return;
            if (self[1] !== target) {
              context.report({
                node: node.source,
                messageId: "deep",
                data: { target, source: self[1] },
              });
            }
          },
        };
      },
    },
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "New folder/**",
  ]),
  // Kode shared tidak boleh bergantung pada modules/ (arah dependency selalu ke bawah).
  {
    files: [
      "src/components/**/*.{ts,tsx}",
      "src/lib/**/*.{ts,tsx}",
      "src/hooks/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/modules", "@/modules/*"],
              message:
                "components/lib/hooks tidak boleh impor dari modules/. Pindahkan kode yang dibutuhkan ke shared.",
            },
          ],
        },
      ],
    },
  },
  // Antar modul hanya boleh lewat barrel index.ts, bukan deep import, dan
  // import relatif maksimal satu level (lebih dari itu pakai alias @/...).
  {
    files: ["src/modules/**/*.{ts,tsx}"],
    plugins: { "modules-guard": modulesGuard },
    rules: {
      "modules-guard/no-cross-module-deep-import": "error",
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["../../*", "../../../*"],
              message:
                "Import relatif maksimal satu level (../x) di dalam modul. Lebih dari itu pakai alias @/...",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;

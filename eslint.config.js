import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["artifacts/", "cache/", "backend/", "frontend/"] },
  js.configs.recommended,
  { languageOptions: { globals: { ...globals.node, ...globals.mocha } } },
];

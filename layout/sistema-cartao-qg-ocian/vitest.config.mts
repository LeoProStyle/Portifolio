import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/vazio.ts", import.meta.url)),
    },
  },
  // O primeiro teste baixa o MongoDB de teste, o que pode demorar.
  test: { include: ["tests/**/*.test.ts"], hookTimeout: 300_000, testTimeout: 30_000 },
});

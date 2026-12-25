import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globalSetup: ["./tests/global-setup.mjs"],
    testTimeout: 15000,
    hookTimeout: 30000,
  },
});

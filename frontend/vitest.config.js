import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  test: {
    environment: "jsdom",

    globals: false,

    setupFiles: ["./src/tests/setup.js"],

    include: [
      "src/tests/**/*.test.{js,jsx}",
      "src/tests/**/*.spec.{js,jsx}",
    ],

    clearMocks: true,
    restoreMocks: true,

    testTimeout: 10000,
    hookTimeout: 10000,

    coverage: {
      provider: "v8",

      enabled: false,

      include: [
        "src/**/*.{js,jsx}",
      ],

      exclude: [
        "src/tests/**",
        "src/**/*.test.{js,jsx}",
        "src/**/*.spec.{js,jsx}",
      ],

      reporter: [
        "text",
        "html",
        "json",
        "json-summary",
        "lcov",
      ],

      reportsDirectory: "./coverage",

      clean: true,
      cleanOnRerun: true,

      reportOnFailure: true,

      thresholds: {
        statements: 95,
        branches: 95,
        functions: 95,
        lines: 95,
      },
    },
  },
});
import { register } from "node:module";

// Mock @env resolution for Node testing environment
register(
  "data:text/javascript," +
    encodeURIComponent(`
      export function resolve(specifier, context, nextResolve) {
        if (specifier === "@env") {
          return {
            format: "module",
            url: "data:text/javascript," + encodeURIComponent("export const GEMINI_API_KEY = 'test-key';"),
            shortCircuit: true,
          };
        }
        return nextResolve(specifier, context);
      }
    `)
);

await import("./geminiService.test.mjs");
await import("../scripts/migrateToEvents.test.mjs");
await import("./profileSync.test.mjs");

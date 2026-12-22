/** Schema-only handoff examples. Never import these into production commands. */
import { readFileSync } from "node:fs";
export interface HandoffExample { name: string; method: string; path: string; body?: Record<string, unknown>; query?: Record<string, unknown>; note?: string }
const catalog: { scope: string; examples: HandoffExample[] } = JSON.parse(readFileSync("src/tests/fixtures/handoff/request-examples.json", "utf8"));
export const handoffExamples = catalog.examples;
export const handoffExampleProvenance = {
  scope: catalog.scope,
  // Rút từ docs/frontend-backend-handoff (đã xóa ở c64744d); bỏ các ví dụ nhắn tin vì backend không còn API đó.
  source: "src/tests/fixtures/handoff/request-examples.json",
} as const;

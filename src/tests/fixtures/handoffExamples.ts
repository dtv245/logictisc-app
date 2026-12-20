/** Immutable schema-only handoff examples. Never import these into production commands. */
import { readFileSync } from "node:fs";
export interface HandoffExample { name: string; method: string; path: string; body?: Record<string, unknown>; query?: Record<string, unknown>; note?: string }
const catalog: { scope: string; examples: HandoffExample[] } = JSON.parse(readFileSync("src/tests/fixtures/handoff/request-examples.json", "utf8"));
export const handoffExamples = catalog.examples;
export const handoffExampleProvenance = {
  scope: catalog.scope,
  // Bản gốc nằm trong docs/frontend-backend-handoff (đã xóa ở c64744d); giữ nguyên byte làm dữ liệu test.
  source: "src/tests/fixtures/handoff/request-examples.json",
  sha256: "cf0d5e53fa688fcb3c59a1978acf836783a49d30d93d8c0798d1cf0f1ed1ea9e",
} as const;

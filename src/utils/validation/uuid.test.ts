import { describe, expect, it } from "vitest";

import { isUuid, UUID_PATTERN } from "@/utils/validation/uuid";

describe("uuid", () => {
  it("validates valid UUIDs correctly", () => {
    expect(isUuid("123e4567-e89b-12d3-a456-426614174000")).toBe(true);
    expect(isUuid("A987FBC9-4BED-4202-878E-00EBBEB304AC")).toBe(true);
  });

  it("rejects invalid UUID strings or undefined", () => {
    expect(isUuid(undefined)).toBe(false);
    expect(isUuid("")).toBe(false);
    expect(isUuid("not-a-uuid")).toBe(false);
    expect(isUuid("123e4567-e89b-12d3-a456-42661417400")).toBe(false); // too short
  });

  it("exports UUID_PATTERN regex", () => {
    expect(UUID_PATTERN).toBeInstanceOf(RegExp);
    expect(UUID_PATTERN.test("123e4567-e89b-12d3-a456-426614174000")).toBe(true);
  });
});

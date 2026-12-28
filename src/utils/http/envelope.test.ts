/**
 * Verifies strict parsing of the common Spring response contracts.
 */

import { describe, expect, it } from "vitest";

import { readApiResponse, readMetaPagedResponse, readPagedResponse } from "@/utils/http/envelope";

const meta = {
  timestamp: "2026-07-27T03:00:00Z",
  path: "/api/widgets",
  requestId: "8a176d1e-6fb5-44f4-b909-ffa178cdac2b",
};

describe("readApiResponse", () => {
  it("reads an exact envelope without changing a null payload", () => {
    expect(
      readApiResponse({
        success: true,
        code: "SUCCESS",
        message: "SUCCESS",
        data: null,
        errors: [],
        meta,
      }),
    ).toEqual({
      success: true,
      code: "SUCCESS",
      message: "SUCCESS",
      data: null,
      errors: [],
      meta,
    });
  });

  it("rejects envelopes that omit required data or metadata", () => {
    expect(
      readApiResponse({
        success: true,
        code: "SUCCESS",
        message: "SUCCESS",
        errors: [],
        meta,
      }),
    ).toBeNull();

    expect(
      readApiResponse({
        success: false,
        code: "VALIDATION_FAILED",
        message: "VALIDATION_FAILED",
        data: null,
        errors: [],
        meta: {
          timestamp: "2026-07-27T03:00:00Z",
          path: "/api/widgets",
        },
      }),
    ).toBeNull();
  });
});

describe("readPagedResponse", () => {
  it("reads the one-based paged response", () => {
    expect(
      readPagedResponse<{ id: string }>({
        items: [{ id: "widget-1" }],
        totalItems: 1,
        totalPages: 1,
        currentPage: 1,
        pageSize: 20,
      }),
    ).toEqual({
      items: [{ id: "widget-1" }],
      totalItems: 1,
      totalPages: 1,
      currentPage: 1,
      pageSize: 20,
    });
  });

  it("rejects zero-based pages and an oversized server page", () => {
    expect(
      readPagedResponse({
        items: [],
        totalItems: 0,
        totalPages: 0,
        currentPage: 0,
        pageSize: 20,
      }),
    ).toBeNull();

    expect(
      readPagedResponse({
        items: [],
        totalItems: 0,
        totalPages: 0,
        currentPage: 1,
        pageSize: 101,
      }),
    ).toBeNull();
  });
});

describe("readMetaPagedResponse", () => {
  const pagination = { hasNext: true, hasPrevious: false, page: 1, size: 20, total: 41, totalPages: 3 };
  const envelope = (changes: object = {}) => ({
    success: true, code: "OK", message: "", data: [{ id: "widget-1" }], errors: [], meta: { ...meta, pagination }, ...changes,
  });

  it("reads rows from data and page counts from meta", () => {
    expect(readMetaPagedResponse(envelope())).toEqual({
      items: [{ id: "widget-1" }], totalItems: 41, totalPages: 3, currentPage: 1, pageSize: 20,
    });
  });

  it("rejects missing page counts, a non-list and a failed response", () => {
    expect(readMetaPagedResponse(envelope({ meta }))).toBeNull();
    expect(readMetaPagedResponse(envelope({ data: { id: "widget-1" } }))).toBeNull();
    expect(readMetaPagedResponse(envelope({ success: false }))).toBeNull();
  });
});

describe("readApiResponse params", () => {
  it("joins a list of primitives so translations can interpolate it", () => {
    const parsed = readApiResponse({
      success: false,
      code: "ENUM_VALUE_INVALID",
      message: "status must be one of [PENDING, ASSIGNED]",
      data: null,
      errors: [],
      meta,
      params: { field: "status", allowed: ["PENDING", "ASSIGNED"], nested: [{ a: 1 }], empty: [] },
    });
    expect(parsed?.params).toEqual({ field: "status", allowed: "PENDING, ASSIGNED" });
  });
});

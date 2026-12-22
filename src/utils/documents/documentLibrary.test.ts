import { describe, expect, it } from "vitest";

import type { Document } from "@/types/documents/document.types";
import { filterAndSortDocuments, summarizeDocuments } from "@/utils/documents/documentLibrary";

const doc = (id: string, overrides: Partial<Document> = {}): Document =>
  ({ id, fileName: `${id}.pdf`, status: "active", ...overrides }) as Document;

const docs = [
  doc("b", { type: "BILL_OF_LADING", fileSizeBytes: 300, capturedAt: "2026-01-02T00:00:00Z" }),
  doc("a", { type: "inspection", fileSizeBytes: 100, capturedAt: "2026-01-03T00:00:00Z", loadId: "LOAD-77" }),
  doc("c", { type: "receipt", status: "archived", capturedAt: "2026-01-01T00:00:00Z", description: "Hóa đơn tháng" }),
];

describe("summarizeDocuments", () => {
  it("counts sizes, transport, fleet and active documents on the page", () => {
    expect(summarizeDocuments(docs, 42)).toEqual({
      totalDocuments: 42,
      totalSizeBytes: 400,
      transportCount: 1,
      fleetCount: 1,
      activeCount: 2,
    });
  });
});

describe("filterAndSortDocuments", () => {
  it("sorts newest first by default, and by the other orders on request", () => {
    expect(filterAndSortDocuments(docs, "", "newest").map((d) => d.id)).toEqual(["a", "b", "c"]);
    expect(filterAndSortDocuments(docs, "", "oldest").map((d) => d.id)).toEqual(["c", "b", "a"]);
    expect(filterAndSortDocuments(docs, "", "nameAsc").map((d) => d.id)).toEqual(["a", "b", "c"]);
    expect(filterAndSortDocuments(docs, "", "sizeDesc").map((d) => d.id)).toEqual(["b", "a", "c"]);
  });

  it("searches name, description and load id, ignoring case and spaces", () => {
    expect(filterAndSortDocuments(docs, "  load-77 ", "newest").map((d) => d.id)).toEqual(["a"]);
    expect(filterAndSortDocuments(docs, "HÓA ĐƠN", "newest").map((d) => d.id)).toEqual(["c"]);
  });

  it("does not change the input array", () => {
    const input = [...docs];
    filterAndSortDocuments(input, "", "nameAsc");
    expect(input.map((d) => d.id)).toEqual(["b", "a", "c"]);
  });
});

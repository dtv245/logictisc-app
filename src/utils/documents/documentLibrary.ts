/** SPLIT-08: page-local search, sort and summary of the document library. */
import type { Document } from "@/types/documents/document.types";
import { normalizeDocumentType } from "@/utils/documents/documentType";

export type DocumentSort = "newest" | "oldest" | "nameAsc" | "sizeDesc";

export interface DocumentLibraryStats {
  totalDocuments: number;
  totalSizeBytes: number;
  transportCount: number;
  fleetCount: number;
  activeCount: number;
}

/** Counts on the loaded page; `totalDocuments` is the server total. */
export function summarizeDocuments(documents: readonly Document[], total: number): DocumentLibraryStats {
  let totalSizeBytes = 0;
  let transportCount = 0;
  let fleetCount = 0;
  let activeCount = 0;

  for (const doc of documents) {
    if (doc.fileSizeBytes) {
      totalSizeBytes += doc.fileSizeBytes;
    }
    const docType = normalizeDocumentType(doc.type);
    if (docType === "bill_of_lading" || docType === "proof_of_delivery") {
      transportCount++;
    }
    if (docType === "driver_license" || docType === "inspection") {
      fleetCount++;
    }
    if (doc.status === "active") {
      activeCount++;
    }
  }

  return { totalDocuments: total, totalSizeBytes, transportCount, fleetCount, activeCount };
}

const capturedTime = (doc: Document): number => new Date(doc.capturedAt ?? doc.createdAt ?? 0).getTime();

/**
 * Search stays page-local until the document API supports a search field.
 * Matches file name, description, original name, load id and truck id.
 */
export function filterAndSortDocuments(
  documents: readonly Document[],
  query: string,
  sortBy: DocumentSort,
): Document[] {
  let result = [...documents];

  const q = query.trim().toLowerCase();
  if (q) {
    result = result.filter(
      (d) =>
        d.fileName.toLowerCase().includes(q) ||
        (d.description && d.description.toLowerCase().includes(q)) ||
        (d.originalFileName && d.originalFileName.toLowerCase().includes(q)) ||
        (d.loadId && d.loadId.toLowerCase().includes(q)) ||
        (d.truckId && d.truckId.toLowerCase().includes(q)),
    );
  }

  result.sort((a, b) => {
    if (sortBy === "nameAsc") return a.fileName.localeCompare(b.fileName);
    if (sortBy === "sizeDesc") return (b.fileSizeBytes ?? 0) - (a.fileSizeBytes ?? 0);
    if (sortBy === "oldest") return capturedTime(a) - capturedTime(b);
    return capturedTime(b) - capturedTime(a);
  });

  return result;
}

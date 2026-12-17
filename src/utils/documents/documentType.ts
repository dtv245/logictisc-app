/** Pure helpers for stored document types and file names. */

/**
 * Lấy đuôi tệp tin in hoa (PDF, PNG, JPG, v.v.).
 */
export function getFileExtension(fileName?: string | null): string {
  if (!fileName) return "FILE";
  const lastDot = fileName.lastIndexOf(".");
  if (lastDot === -1 || lastDot === fileName.length - 1) return "FILE";
  return fileName.slice(lastDot + 1).toUpperCase();
}

/**
 * Document types are stored inconsistently: some rows use `BILL_OF_LADING`,
 * while uploads and other categories use lowercase snake_case. Normalize only
 * for display and grouping — the server filter still receives the exact stored
 * value chosen from the category list.
 */
export function normalizeDocumentType(type?: string | null): string {
  return (type ?? "").trim().toLowerCase();
}

/** Locale key for a stored document type, without assuming its original casing. */
export function documentTypeLabelKey(type?: string | null): string {
  const normalized = normalizeDocumentType(type);
  return normalized ? `documents.upload.types.${normalized}` : "";
}

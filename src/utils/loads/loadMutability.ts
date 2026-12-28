import { isStatus } from "@/utils/status/statusMatch";

/**
 * Trạng thái cuối của Load. Backend (`LoadService.update`) từ chối sửa Load ở các
 * trạng thái này bằng 422 LOAD_IMMUTABLE_STATUS, nên UI không mở luồng sửa.
 */
export const LOAD_FINAL_STATUSES = ["DELIVERED", "CANCELLED", "COMPLETED"] as const;

export const isLoadFinalStatus = (status: unknown): boolean =>
  LOAD_FINAL_STATUSES.some((finalStatus) => isStatus(status, finalStatus));

/** True khi bản ghi Load còn sửa được (không có trạng thái cuối). */
export function isLoadEditable(record: unknown): boolean {
  if (typeof record !== "object" || record === null) return true;
  return !isLoadFinalStatus((record as { status?: unknown }).status);
}

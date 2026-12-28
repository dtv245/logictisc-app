/**
 * Những gì AI điều phối của backend đang làm. API chưa trả các bảng này, nên khi backend đổi luật
 * thì phải sửa ở đây: `GapRuleEngine`, `DispatchEvidenceService.rank`, `AiDispatchService`.
 */
import type { AiGapSeverity } from "@/types/ai/ai.types";

/** Các mục được kiểm tra trên mỗi đơn, mục chặn đứng trước. */
export const ORDER_CHECKS: readonly { code: string; severity: AiGapSeverity }[] = [
  { code: "MISSING_ORIGIN_ADDRESS", severity: "BLOCKING" },
  { code: "MISSING_DESTINATION_ADDRESS", severity: "BLOCKING" },
  { code: "MISSING_ORIGIN_COORDINATES", severity: "BLOCKING" },
  { code: "MISSING_DESTINATION_COORDINATES", severity: "BLOCKING" },
  { code: "MISSING_PICKUP_SCHEDULE", severity: "BLOCKING" },
  { code: "MISSING_DELIVERY_SCHEDULE", severity: "BLOCKING" },
  { code: "INVALID_APPOINTMENT_WINDOW", severity: "BLOCKING" },
  { code: "HAZMAT_DETAILS_MISSING", severity: "BLOCKING" },
  { code: "MISSING_REVENUE", severity: "BLOCKING" },
  { code: "MISSING_DISTANCE", severity: "WARNING" },
  { code: "MISSING_DISPATCHER", severity: "WARNING" },
  { code: "NOTE_CONFLICT", severity: "WARNING" },
];

/** Điểm của một xe trên thang 100: mỗi tiêu chí so với xe tốt nhất trong các xe đạt. */
export const SCORING_CRITERIA = [
  { key: "distance", weight: 40 },
  { key: "time", weight: 30 },
  { key: "pay", weight: 30 },
] as const;

/** Mức mặc định; máy chủ đổi được nhưng API chưa trả. */
export const SUGGESTION_LIFETIME_HOURS = 24;

/** Dữ liệu trong một lần gọi dịch vụ AI khi xếp hạng xe. */
export const SENT_TO_PROVIDER = ["distance", "arrival", "driving", "pay", "notes"] as const;
export const NEVER_SENT_TO_PROVIDER = ["driver", "plate", "customer", "papers", "bank"] as const;

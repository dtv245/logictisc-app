/** Các giá trị backend nhận khi lọc quyết toán, xếp theo thứ tự xử lý. */
import type { SettlementStatus, SettlementType } from "@/types/settlements/settlement.dto";

export const SETTLEMENT_STATUSES: readonly SettlementStatus[] = [
  "CALCULATED", "VALIDATION_REQUIRED", "IN_REVIEW", "APPROVED", "LOCKED", "PAYMENT_SCHEDULED", "PAID",
];

export const SETTLEMENT_TYPES: readonly SettlementType[] = ["ORIGINAL", "ADJUSTMENT", "REVERSAL"];

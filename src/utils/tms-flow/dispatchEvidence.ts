/**
 * Backend chỉ ghi lý do loại xe bằng câu tiếng Việt nối liền nhau trong mục thiếu thông tin
 * `DISPATCH_EVIDENCE_MISSING`. Tách ra từng xe, tài xế để hiện thành bảng và dịch được.
 */
export const DISPATCH_EVIDENCE_RULE = "DISPATCH_EVIDENCE_MISSING";

const PATTERNS = {
  driverInactive: /^Tài xế (.+) không ở trạng thái ACTIVE/u,
  noPosition: /^Xe (.+) chưa có tọa độ vị trí hiện tại/u,
  noHours: /^Tài xế (.+) chưa có bản ghi HOS/u,
  noBreakTime: /^Bản ghi HOS của tài xế (.+) chưa có thời gian đến kỳ nghỉ bắt buộc/u,
  oldHours: /^Bản ghi HOS của tài xế (.+) đã quá hạn/u,
  hoursViolation: /^Tài xế (.+) đang có vi phạm HOS/u,
  noPay: /^Chưa có đơn giá lương hiệu lực .* cho tài xế (.+)$/u,
  tooLate: /^Tài xế (.+) không thể đến trước deadline/u,
  breakNeeded: /^Tài xế (.+) cần nghỉ bắt buộc/u,
  notEnoughHours: /^HOS của tài xế (.+) không đủ/u,
  noRoute: /^Không lấy được tuyến đường xác thực cho xe ([^:]+)/u,
} as const;

export type ExcludedReason = keyof typeof PATTERNS;

export interface ExcludedTruck {
  /** Không nhận ra câu thì giữ nguyên câu của backend. */
  reason?: ExcludedReason;
  /** Biển số xe hoặc tên tài xế. */
  subject?: string;
  text: string;
}

export const parseDispatchEvidence = (evidence: string | null | undefined): ExcludedTruck[] =>
  (evidence ?? "")
    .split(/(?<=\.)\s+/u)
    .map((sentence) => sentence.trim().replace(/\.$/u, ""))
    .filter(Boolean)
    .map((text) => {
      for (const [reason, pattern] of Object.entries(PATTERNS)) {
        const subject = pattern.exec(text)?.[1]?.trim();
        if (subject) return { reason: reason as ExcludedReason, subject, text };
      }
      return { text };
    });

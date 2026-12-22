/** SPLIT-05: display values of one AI dispatch candidate (pure, no React). */
import type { AiDispatchCandidate, AiDispatchUtilities } from "@/types/ai/ai.types";

export interface AiCandidateUtilityRow {
  key: keyof AiDispatchUtilities;
  label: string;
  /** Normalised 0–100 score; null when the backend did not send one. */
  score: number | null;
  /** Raw metric text; undefined when there is nothing to show. */
  display: string | undefined;
  color: string;
}

export interface AiCandidatePresentation {
  isExecuted: boolean;
  isRejected: boolean;
  isPending: boolean;
  truckNumber: string;
  /** 0–100; scores sent as a 0–1 ratio are scaled. Null when not scored yet. */
  displayScore: number | null;
  confidenceDisplay: string;
  utilities: AiCandidateUtilityRow[];
}

const percent = (ratio: number): number => Math.round(ratio * 100);

/**
 * The backend sends raw metrics (ratios, miles, hours), not normalised utility
 * scores. A missing value is shown as missing ("—"), never as an invented score.
 */
export function describeAiCandidate(candidate: AiDispatchCandidate): AiCandidatePresentation {
  const status = String(candidate.status || "").toUpperCase();
  const { utilities, metrics } = candidate;
  const score = candidate.score;

  return {
    isExecuted: status === "EXECUTED" || status === "APPROVED",
    isRejected: status === "REJECTED",
    isPending: status === "PENDING" || status === "SUGGESTED",
    truckNumber: candidate.truckNumber || candidate.truckPlate || "Xe chưa gán",
    displayScore: score == null ? null : score <= 1.0 && score > 0 ? percent(score) : score,
    confidenceDisplay:
      candidate.confidence ??
      (candidate.confidenceScore != null ? `${candidate.confidenceScore}%` : "Cần xác minh"),
    utilities: [
      {
        key: "margin",
        label: "1. Biên lợi nhuận (Margin)",
        score: utilities?.margin?.score ?? null,
        display:
          utilities?.margin?.displayValue ??
          (metrics?.expectedMarginRatio != null ? `Tỷ suất: ${percent(metrics.expectedMarginRatio)}%` : undefined),
        color: "#52c41a",
      },
      {
        key: "onTime",
        label: "2. Đúng giờ (On-time)",
        score: utilities?.onTime?.score ?? null,
        display:
          utilities?.onTime?.displayValue ??
          (metrics?.onTimeProbability != null ? `Xác suất: ${percent(metrics.onTimeProbability)}%` : undefined),
        color: "#1677ff",
      },
      {
        key: "deadhead",
        label: "3. Chạy rỗng (Deadhead)",
        score: utilities?.deadhead?.score ?? null,
        display:
          utilities?.deadhead?.displayValue ??
          (metrics?.deadheadMiles != null ? `Chạy rỗng: ${metrics.deadheadMiles} dặm` : undefined),
        color: "#faad14",
      },
      {
        key: "hos",
        label: "4. Luật an toàn (HOS)",
        score: utilities?.hos?.score ?? null,
        display:
          utilities?.hos?.displayValue ??
          (metrics?.hosRemainingHours != null ? `Còn lại: ${metrics.hosRemainingHours}h lái xe` : undefined),
        color: "#722ed1",
      },
    ],
  };
}

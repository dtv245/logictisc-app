/**
 * Tiến trình vận chuyển của Load, chỉ từ dữ liệu backend trả về:
 * mốc thời gian dispatchedAt / pickedUpAt / deliveredAt / cancelledAt và trạng thái COMPLETED.
 * Không suy luận một bước đã xong khi không có mốc của chính nó (trừ bước trước một bước đã có mốc,
 * vì backend không cho lấy hàng trước khi điều phối).
 */
import type { LoadResponse } from "@/types/loads/load.dto";
import type { TmsRiskLevel } from "@/types/tms-flow/tmsFlow.types";

export type LoadProgressStepKey = "created" | "dispatched" | "pickedUp" | "inTransit" | "delivered" | "completed";
export type LoadProgressStepStatus = "finish" | "process" | "wait";

export interface LoadProgressStep {
  key: LoadProgressStepKey;
  status: LoadProgressStepStatus;
  /** Mốc thời gian backend ghi nhận cho bước này (nếu có). */
  at?: string | null;
}

export type LoadProgress =
  | { kind: "cancelled"; cancelledAt?: string | null }
  | { kind: "active"; steps: LoadProgressStep[]; current: number; atRisk: boolean };

const isStatus = (load: Pick<LoadResponse, "status">, value: string) =>
  (load.status ?? "").trim().toUpperCase() === value;

export function buildLoadProgress(
  load: Pick<LoadResponse, "status" | "dispatchedAt" | "pickedUpAt" | "deliveredAt" | "cancelledAt">,
  risk: TmsRiskLevel = "none",
): LoadProgress {
  if (load.cancelledAt || isStatus(load, "CANCELLED")) {
    return { kind: "cancelled", cancelledAt: load.cancelledAt ?? null };
  }
  const completed = isStatus(load, "COMPLETED");
  const delivered = Boolean(load.deliveredAt) || completed;
  const pickedUp = Boolean(load.pickedUpAt) || delivered;
  const dispatched = Boolean(load.dispatchedAt) || pickedUp;
  // Đang vận chuyển = đã lấy hàng, chưa giao; xong khi đã giao.
  const reached: Record<LoadProgressStepKey, boolean> = {
    created: true,
    dispatched,
    pickedUp,
    inTransit: delivered,
    delivered,
    completed,
  };
  const order: LoadProgressStepKey[] = ["created", "dispatched", "pickedUp", "inTransit", "delivered", "completed"];
  const firstOpen = order.findIndex((key) => !reached[key]);
  const current = firstOpen === -1 ? order.length - 1 : firstOpen;
  const at: Partial<Record<LoadProgressStepKey, string | null | undefined>> = {
    dispatched: load.dispatchedAt,
    pickedUp: load.pickedUpAt,
    delivered: load.deliveredAt,
  };
  const steps = order.map<LoadProgressStep>((key, index) => ({
    key,
    status: reached[key] ? "finish" : index === current ? "process" : "wait",
    ...(at[key] ? { at: at[key] } : {}),
  }));
  return { kind: "active", steps, current, atRisk: risk !== "none" && !delivered };
}

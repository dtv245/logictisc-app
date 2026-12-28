/** Hạn giấy tờ của tài xế: giấy nào đang dùng, còn bao nhiêu ngày, có chặn xếp chuyến không. */
import type {
  DriverAvailability,
  DriverExpiringItemView,
  DriverExpiryStatus,
  DriverHealthCheckView,
  DriverLicenseView,
} from "@/types/drivers/driver-profile.types";
import type { StatusTone } from "@/types/status.types";
import { statusTone } from "@/utils/status/statusTone";

const daysUntil = (date: string, now: Date): number | null => {
  const timestamp = Date.parse(date);
  if (!Number.isFinite(timestamp)) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const expiry = new Date(timestamp);
  const expiryDay = new Date(expiry.getFullYear(), expiry.getMonth(), expiry.getDate()).getTime();
  return Math.ceil((expiryDay - today) / 86_400_000);
};

interface DatedPaper {
  active: boolean;
  expiryDate: string;
}

/** Giấy đang dùng là giấy còn hiệu lực có ngày hết hạn xa nhất. */
export const currentPaper = <TPaper extends DatedPaper>(papers: readonly TPaper[]): TPaper | undefined =>
  papers
    .filter(({ active }) => active)
    .sort((left, right) => right.expiryDate.localeCompare(left.expiryDate))[0];

export type PaperState = "VALID" | "left" | "missing" | "over" | "today";

export interface PaperDue {
  /** Số ngày còn lại hoặc đã quá, luôn dương. */
  days: number;
  state: PaperState;
  tone: StatusTone;
}

export const paperDue = (
  paper: { expiryDate: string; expiryStatus: DriverExpiryStatus } | undefined,
  now: Date,
): PaperDue => {
  if (!paper) return { days: 0, state: "missing", tone: "warning" };
  const days = daysUntil(paper.expiryDate, now) ?? 0;
  const tone = statusTone(paper.expiryStatus, "expiry");
  if (paper.expiryStatus === "VALID") return { days, state: "VALID", tone };
  if (days < 0 || paper.expiryStatus === "EXPIRED") return { days: Math.abs(days), state: "over", tone };
  return { days, state: days === 0 ? "today" : "left", tone };
};

/** Màu nhắc theo số ngày còn lại: trong 7 ngày là gấp, trong 30 ngày là sắp tới. */
export const expiryTone = (daysLeft: number): StatusTone => {
  if (daysLeft < 0) return "error";
  if (daysLeft <= 7) return "urgent";
  return daysLeft <= 30 ? "warning" : "neutral";
};

/** Giấy sắp hết hạn sớm nhất của từng tài xế. */
export const nearestExpiring = (
  items: readonly DriverExpiringItemView[],
): ReadonlyMap<string, DriverExpiringItemView> => {
  const nearest = new Map<string, DriverExpiringItemView>();
  for (const item of items) {
    const known = nearest.get(item.driverId);
    if (!known || item.daysUntilExpiry < known.daysUntilExpiry) nearest.set(item.driverId, item);
  }
  return nearest;
};

export type DriverPaperKind = "HEALTH_CHECK" | "LICENSE";

interface RequiredPapers {
  health?: DriverHealthCheckView;
  license?: DriverLicenseView;
}

export const requiredPapers = ({ health, license }: RequiredPapers, now: Date) =>
  [
    { due: paperDue(license, now), kind: "LICENSE" as const, paper: license },
    { due: paperDue(health, now), kind: "HEALTH_CHECK" as const, paper: health },
  ];

export type DriverBlock = { kind: "availability"; availability: "ON_LEAVE" | "SUSPENDED" } | { kind: "paper"; paper: DriverPaperKind };

/** Bằng lái hoặc giấy khám sức khỏe quá hạn, đang nghỉ phép hay tạm ngưng thì chưa xếp chuyến. */
export const driverBlock = (
  { health, license }: RequiredPapers,
  availability: DriverAvailability | null | undefined,
): DriverBlock | null => {
  if (license?.expiryStatus === "EXPIRED") return { kind: "paper", paper: "LICENSE" };
  if (health?.expiryStatus === "EXPIRED") return { kind: "paper", paper: "HEALTH_CHECK" };
  return availability === "ON_LEAVE" || availability === "SUSPENDED" ? { availability, kind: "availability" } : null;
};

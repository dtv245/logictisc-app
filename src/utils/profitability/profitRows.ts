/** Đổi báo cáo lợi nhuận của backend thành dòng bảng: thu, từng khoản chi, lãi và còn thiếu khoản nào. */
import type { LaneProfitabilityReport, TruckProfitabilityReport } from "@/types/handoff.generated";
import type { LoadFinancialSummaryDto } from "@/types/profitability/profitability.dto";
import { REPORT_CURRENCY } from "@/utils/dashboard/reports";
import { provinceName } from "@/utils/formatters/provinceName";

export const COST_KINDS = ["fuel", "toll", "driver", "other"] as const;
export type CostKind = (typeof COST_KINDS)[number];

const KIND_OF_CATEGORY: Readonly<Record<string, CostKind>> = { DRIVER: "driver", FUEL: "fuel", TOLL: "toll" };

/** Lý do chưa chốt được lãi: chưa có hóa đơn, chưa có chi phí, hoặc thiếu một khoản. */
export type ProfitGap = "invoice" | "cost" | "fuel" | "driver" | "unclassified" | "tripCosts";

interface CostLine {
  amount?: number | string | null;
  behavior?: string;
  category?: string;
  costId?: string;
}

interface Classification {
  costs?: readonly CostLine[];
  unallocatedTripCosts?: readonly CostLine[];
}

export type ProfitFigures = {
  cost: number;
  costs: Record<CostKind, number>;
  currency: string;
  gaps: ProfitGap[];
  /** Phần trăm tiền thu còn lại thành lãi. */
  margin: number | null;
  /** `null` là chưa kết luận được, khác với hòa vốn. */
  profit: number | null;
  revenue: number;
  /** Chi phí đã ghi cho cả chuyến nhưng chưa chia cho đơn nào, nên chưa nằm trong `cost`. */
  tripCosts: readonly CostLine[];
};

export type LoadProfitRow = ProfitFigures & { key: string; kind: "load"; number: string | null; quoted: number | null };
export type TruckProfitRow = ProfitFigures & { key: string; kind: "truck"; loadCount: number; name: string | null; truckId: string | null };
export type LaneProfitRow = ProfitFigures & { from: string | null; key: string; kind: "lane"; loadCount: number; to: string | null };
export type ProfitRow = LaneProfitRow | LoadProfitRow | TruckProfitRow;

const amountOf = (value: number | string | null | undefined): number => Number(value ?? 0) || 0;

const figuresOf = (
  currency: string | null | undefined,
  revenueAmount: number | string | null | undefined,
  costAmount: number | string | null | undefined,
  classification: Classification | null | undefined,
): ProfitFigures => {
  const lines = classification?.costs ?? [];
  const tripCosts = classification?.unallocatedTripCosts ?? [];
  const revenue = amountOf(revenueAmount);
  const cost = amountOf(costAmount);

  const costs: Record<CostKind, number> = { driver: 0, fuel: 0, other: 0, toll: 0 };
  for (const { amount, category } of lines) {
    const kind = KIND_OF_CATEGORY[category ?? ""];
    if (kind) costs[kind] += amountOf(amount);
  }
  // Phần còn lại lấy từ tổng của backend để các cột luôn cộng đúng bằng tiền chi.
  costs.other = Math.max(0, cost - costs.fuel - costs.toll - costs.driver);

  const gaps: ProfitGap[] = [];
  if (revenue === 0) gaps.push("invoice");
  if (cost === 0) gaps.push("cost");
  else {
    if (costs.fuel === 0) gaps.push("fuel");
    if (costs.driver === 0) gaps.push("driver");
    if (lines.some(({ behavior }) => behavior === "UNCLASSIFIED")) gaps.push("unclassified");
  }
  if (tripCosts.length > 0) gaps.push("tripCosts");

  const profit = revenue === 0 || cost === 0 ? null : revenue - cost;
  return {
    cost,
    costs,
    currency: currency || REPORT_CURRENCY,
    gaps,
    margin: profit === null ? null : Math.round((profit / revenue) * 100),
    profit,
    revenue,
    tripCosts,
  };
};

export const loadProfitRow = (row: LoadFinancialSummaryDto): LoadProfitRow => ({
  ...figuresOf(row.currency, row.actualInvoicedRevenue, row.actualCost, row.costClassification),
  key: row.loadId,
  kind: "load",
  number: row.loadNumber,
  quoted: row.quotedRevenue == null ? null : amountOf(row.quotedRevenue),
});

const byRevenue = (left: ProfitFigures, right: ProfitFigures) => right.revenue - left.revenue;

export const truckProfitRows = (reports: readonly TruckProfitabilityReport[]): TruckProfitRow[] =>
  reports.map((report): TruckProfitRow => ({
    ...figuresOf(report.currency, report.totalRevenue, report.totalCost, report.costClassification),
    key: `${report.truckId ?? "none"}-${report.currency}`,
    kind: "truck",
    loadCount: report.loadCount ?? 0,
    name: report.truckId ? (report.truckNumber ?? null) : null,
    truckId: report.truckId ?? null,
  })).sort(byRevenue);

export const laneProfitRows = (reports: readonly LaneProfitabilityReport[]): LaneProfitRow[] =>
  reports.map((report): LaneProfitRow => ({
    ...figuresOf(report.currency, report.totalRevenue, report.totalCost, report.costClassification),
    from: provinceName(report.originState),
    key: `${report.originState}-${report.destinationState}-${report.currency}`,
    kind: "lane",
    loadCount: report.loadCount ?? 0,
    to: provinceName(report.destinationState),
  })).sort(byRevenue);

export interface ProfitTotals {
  cost: number;
  costs: Record<CostKind, number>;
  /** Số dòng tính bằng tiền khác, không cộng chung với đồng. */
  foreign: number;
  isProvisional: boolean;
  losing: number;
  profit: number | null;
  revenue: number;
  rows: number;
  /** Chi phí chuyến chưa chia, mỗi khoản chỉ tính một lần dù nằm ở nhiều dòng. */
  tripCosts: number;
}

export const profitTotals = (rows: readonly ProfitFigures[]): ProfitTotals => {
  const counted = rows.filter(({ currency }) => currency === REPORT_CURRENCY);
  const sum = (read: (row: ProfitFigures) => number) => counted.reduce((total, row) => total + read(row), 0);
  const revenue = sum((row) => row.revenue);
  const cost = sum((row) => row.cost);
  const tripCosts = new Map(
    counted.flatMap((row) => row.tripCosts.map((line) => [line.costId, amountOf(line.amount)] as const)),
  );
  return {
    cost,
    costs: {
      driver: sum((row) => row.costs.driver),
      fuel: sum((row) => row.costs.fuel),
      other: sum((row) => row.costs.other),
      toll: sum((row) => row.costs.toll),
    },
    foreign: rows.length - counted.length,
    isProvisional: counted.some(({ gaps }) => gaps.length > 0),
    losing: counted.filter(({ profit }) => profit !== null && profit < 0).length,
    profit: revenue === 0 || cost === 0 ? null : revenue - cost,
    revenue,
    rows: counted.length,
    tripCosts: [...tripCosts.values()].reduce((total, value) => total + value, 0),
  };
};

export interface LossReason {
  kind: CostKind;
  /** Khoản này chiếm bao nhiêu phần trăm tiền thu ở các dòng khác; trống khi không có gì để so. */
  others: { max: number; min: number } | null;
  percent: number;
}

/** Khoản chi lớn nhất của một dòng lỗ, so với các dòng khác trong cùng bảng. */
export const lossReason = (row: ProfitFigures, rows: readonly ProfitFigures[]): LossReason | null => {
  if (row.profit === null || row.profit >= 0) return null;
  const share = (item: ProfitFigures, kind: CostKind) => Math.round((item.costs[kind] / item.revenue) * 100);
  const kind = COST_KINDS.reduce((top, item) => (row.costs[item] > row.costs[top] ? item : top));
  const others = rows
    .filter((item) => item !== row && item.currency === row.currency && item.revenue > 0 && item.costs[kind] > 0)
    .map((item) => share(item, kind));
  return {
    kind,
    others: others.length > 0 ? { max: Math.max(...others), min: Math.min(...others) } : null,
    percent: share(row, kind),
  };
};

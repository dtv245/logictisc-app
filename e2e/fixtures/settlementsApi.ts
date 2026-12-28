/** Dữ liệu mẫu của màn Quyết toán: bốn chuyến của một tài xế, chuyến 301 chạy nhiều hơn kế hoạch 39 km. */
import { failure, listPage, paged, uuid, type AppApi } from "./appApi";
import { drivers } from "./tripsApi";

const KM_PER_MILE = 1.609344;
const RATE_PER_KM = 2800;
const miles = (km: number) => km / KM_PER_MILE;

export const settlementId = (n: number) => uuid(700 + n);
const tripId = (number: number) => uuid(number);

export const payPeriods = () => [
  { id: uuid(601), periodCode: "2026-12A", startDate: "2026-12-01", endDate: "2026-12-15", paymentDate: "2027-01-05", status: "OPEN" },
  { id: uuid(602), periodCode: "2026-11B", startDate: "2026-11-16", endDate: "2026-11-30", paymentDate: "2026-12-05", status: "CLOSED" },
];

const RUNS = [
  { actual: 382, day: "2026-12-03", extra: 0, name: "Dĩ An, Cần Thơ, về", number: 291, planned: 382 },
  { actual: 214, day: "2026-12-07", extra: 150_000, name: "Dĩ An, Vũng Tàu, về", number: 296, planned: 214 },
  { actual: 421, day: "2026-12-11", extra: 0, name: "Dĩ An, Cần Thơ, về", number: 301, planned: 382 },
  { actual: 176, day: "2026-12-14", extra: 0, name: "Tân An, Bình Chánh", number: 303, planned: 176 },
];

const line = (id: number, values: Record<string, unknown>) => ({ currency: "VND", id: uuid(800 + id), loadId: null, sourceId: null, tripId: null, ...values });
const runLines = RUNS.flatMap(({ actual, extra, number }, index) => [
  line(index, {
    amount: actual * RATE_PER_KM, description: `Mileage pay ${number}`, lineClass: "EARNING", lineType: "MILEAGE", quantity: miles(actual),
    rate: RATE_PER_KM * KM_PER_MILE, sourceId: uuid(900 + number), tripId: tripId(number), unit: "MILE",
  }),
  ...(extra
    ? [line(20 + index, { amount: extra, description: "Loading", lineClass: "EARNING", lineType: "ACCESSORIAL", quantity: 1, rate: extra, tripId: tripId(number), unit: "ITEM" })]
    : []),
]);
const advance = line(40, {
  amount: 1_000_000, description: "Tạm ứng ngày 05/12", lineClass: "DEDUCTION", lineType: "DEDUCTION", quantity: 1, rate: 1_000_000, unit: "ITEM",
});

interface SettlementRow extends Record<string, unknown> {
  driverId: string;
  id: string;
  payPeriodId: string;
  settlementType: string;
  status: string;
}

const settlement = (n: number, driver: number, status: string, earnings: number, deductions: number, values: Record<string, unknown> = {}): SettlementRow => ({
  approvedAt: ["APPROVED", "LOCKED", "PAID"].includes(status) ? "2026-12-17T03:00:00Z" : null, calculatedAt: "2026-12-16T03:00:00Z", currency: "VND",
  deductionAmount: deductions, driverId: drivers[driver].id, driverName: drivers[driver].fullName, grossEarnings: earnings, id: settlementId(n),
  lockedAt: ["LOCKED", "PAID"].includes(status) ? "2026-12-17T08:00:00Z" : null, parentSettlementId: null, payPeriodCode: "2026-12A", payPeriodId: uuid(601),
  policyId: uuid(650), policyVersion: 3, reimbursementAmount: 0, settlementNet: earnings - deductions, settlementNumber: `DS-${settlementId(n)}`,
  settlementType: "ORIGINAL", status, validationReason: null, ...values,
});

export const settlements = (): SettlementRow[] => [
  settlement(1, 2, "CALCULATED", 3_490_400, 1_000_000, { lines: [...runLines, advance] }),
  settlement(2, 0, "IN_REVIEW", 4_120_000, 0),
  settlement(3, 1, "VALIDATION_REQUIRED", 5_035_000, 500_000, {
    lines: [...runLines, advance], validationReason: "Tài xế nói chuyến 301 chỉ chạy 382 km.",
  }),
  settlement(4, 3, "LOCKED", 2_880_000, 0, { lines: [runLines[0]], payPeriodCode: "2026-11B", payPeriodId: uuid(602), reimbursementAmount: 120_000, settlementNet: 3_000_000 }),
  settlement(5, 3, "CALCULATED", 0, 200_000, {
    lines: [line(60, { amount: 200_000, description: "Thu lại phí cầu đường trả hai lần", lineClass: "DEDUCTION", lineType: "CORRECTION", quantity: 1, rate: 200_000, unit: "ITEM" })],
    parentSettlementId: settlementId(4), payPeriodCode: "2026-11B", payPeriodId: uuid(602), settlementNet: -200_000, settlementType: "ADJUSTMENT",
  }),
];

/** Lệnh đổi trạng thái thật sự đổi bản ghi mẫu, để đi hết các bước trong một bài kiểm thử. */
export const settlementsApi = (rows = settlements()): AppApi => {
  const find = (id: string) => rows.find((row) => row.id === id);
  const command = (status: string, change: (body: Record<string, unknown>) => Record<string, unknown> = () => ({})) =>
    ({ body, params: { id } }: { body: Record<string, unknown>; params: Record<string, string> }) => {
      const row = find(id);
      return row ? Object.assign(row, { status, ...change(body) }) : failure(404, "NOT_FOUND");
    };
  return {
    "GET /api/driver-settlements": ({ query }) =>
      listPage(rows.filter((row) =>
        (["driverId", "payPeriodId", "settlementType", "status"] as const).every((field) => !query[field] || row[field] === query[field]))),
    "GET /api/driver-settlements/:id": ({ params: { id } }) => find(id) ?? failure(404, "NOT_FOUND"),
    "GET /api/drivers": () => paged(drivers),
    "GET /api/pay-periods": () => listPage(payPeriods()),
    "GET /api/trips/:id": ({ params: { id } }) => {
      const run = RUNS.find(({ number }) => tripId(number) === id);
      return run ? { completedAt: `${run.day}T09:00:00Z`, id, name: run.name, number: run.number, status: "COMPLETED", totalDistance: miles(run.planned) } : failure(404, "NOT_FOUND");
    },
    "GET /api/trips/:id/drivers": ({ params: { id } }) =>
      RUNS.filter(({ number }) => tripId(number) === id)
        .map(({ actual, number, planned }) => ({ actualMiles: miles(actual), driverId: drivers[2].id, id: uuid(900 + number), plannedMiles: miles(planned) })),
    "POST /api/driver-settlements/calculate": () => rows[0],
    "POST /api/driver-settlements/:id/approve": command("APPROVED", () => ({ approvedAt: "2026-12-17T03:00:00Z" })),
    "POST /api/driver-settlements/:id/lock": command("LOCKED", () => ({ lockedAt: "2026-12-17T08:00:00Z" })),
    "POST /api/driver-settlements/:id/require-validation": command("VALIDATION_REQUIRED", ({ reason }) => ({ validationReason: reason })),
    "POST /api/driver-settlements/:id/resolve-validation": command("CALCULATED", () => ({ validationReason: null })),
    "POST /api/driver-settlements/:id/submit-review": command("IN_REVIEW"),
  };
};

/** Dữ liệu mẫu của màn Bảng lương: bảng lương tháng 11 của sáu tài xế, đang chờ duyệt. */
import { failure, listPage, raw, uuid, type AppApi } from "./appApi";

export const payrollId = uuid(1101);
export const novemberId = uuid(603);
const NAMES = ["Nguyễn Văn An", "Võ Thành Đạt", "Trần Quốc Bảo", "Lê Minh Tuấn", "Đỗ Mạnh Hùng", "Phạm Văn Dũng"];
const GROSS = [7_842_000, 7_215_000, 6_480_000, 8_930_000, 5_360_000, 6_725_000];
const ADVANCES = [1_000_000, 0, 500_000, 0, 0, 1_500_000];
const INSURANCE = 630_000;
const driverId = (index: number) => uuid(2100 + index);
const itemId = (index: number) => uuid(1200 + index);
const settlementId = (index: number) => uuid(1300 + index);

const periods = () => [
  { endDate: "2026-11-30", id: novemberId, paymentDate: "2026-12-05", periodCode: "2026-11", startDate: "2026-11-01", status: "OPEN" },
  { endDate: "2026-12-15", id: uuid(601), paymentDate: "2027-01-05", periodCode: "2026-12A", startDate: "2026-12-01", status: "OPEN" },
];

const settlements = () =>
  NAMES.map((driverName, index) => ({
    approvedAt: "2026-12-01T03:00:00Z", calculatedAt: "2026-12-01T02:00:00Z", currency: "VND", deductionAmount: ADVANCES[index], driverId: driverId(index),
    driverName, grossEarnings: GROSS[index], id: settlementId(index), lockedAt: "2026-12-01T04:00:00Z", parentSettlementId: null, payPeriodCode: "2026-11",
    payPeriodId: novemberId, policyId: uuid(650), policyVersion: 3, reimbursementAmount: 0, settlementNet: GROSS[index] - ADVANCES[index],
    settlementNumber: `DS-${settlementId(index)}`, settlementType: "ORIGINAL", status: "LOCKED", validationReason: null,
  }));

const item = (index: number) => ({
  calculationSnapshotJson: JSON.stringify({ jurisdictionResolution: { profileId: uuid(1400 + index), profileVersion: 1, source: "EMPLOYEE_PROFILE" } }),
  currency: "VND", driverId: driverId(index), effectiveDate: "2026-12-05", grossAmount: GROSS[index], id: itemId(index), incomeTaxAmount: 0 as number | null,
  insuranceAmount: INSURANCE as number | null, jurisdiction: { countryCode: "VN", localityCode: null, subdivisionCode: null } as object | null,
  netAmount: (GROSS[index] - INSURANCE - ADVANCES[index]) as number | null, noPaymentReason: null, noPaymentReasonCode: null, noPaymentRequiredAt: null,
  noPaymentRequiredBy: null, otherDeductionAmount: ADVANCES[index], policyId: uuid(1500) as string | null, policyVersion: 2 as number | null,
  reimbursementAmount: 0, settlementIds: [settlementId(index)], status: "CALCULATED", taxAvailability: "AVAILABLE", validationReason: null as string | null,
  workerClassification: "EMPLOYEE" as string | null,
});

const reached = (status: string, states: string[], time: string) => (states.includes(status) ? time : null);

export const payrollRun = (status = "IN_REVIEW") => ({
  approvedAt: reached(status, ["APPROVED", "LOCKED", "PAYMENT_SCHEDULED", "COMPLETED"], "2026-12-03T07:00:00Z"), calculatedAt: "2026-12-02T03:00:00Z",
  completedAt: null, completedBy: null, completionSource: null, currency: "VND", effectiveDate: "2026-12-05", id: payrollId, items: NAMES.map((_, index) => item(index)),
  lockedAt: reached(status, ["LOCKED", "PAYMENT_SCHEDULED", "COMPLETED"], "2026-12-04T02:00:00Z"), payPeriodId: novemberId, runNumber: `PR-${payrollId}`, status,
  validationReason: null as string | null,
});

/** Hai tài xế chưa có hồ sơ lương nên chưa tính được thuế. */
export const blockedRun = () => {
  const run = payrollRun("VALIDATION_REQUIRED");
  const block = (index: number, validationReason: string) => Object.assign(run.items[index], {
    incomeTaxAmount: null, insuranceAmount: null, jurisdiction: null, netAmount: null, policyId: null, policyVersion: null, status: "VALIDATION_REQUIRED",
    taxAvailability: "UNAVAILABLE", validationReason,
  });
  block(1, "PAYROLL_JURISDICTION_NOT_CONFIGURED");
  block(4, "PAYROLL_WORKER_CLASSIFICATION_NOT_CONFIGURED");
  run.validationReason = "PAYROLL_JURISDICTION_NOT_CONFIGURED,PAYROLL_WORKER_CLASSIFICATION_NOT_CONFIGURED";
  return run;
};

const payslipOf = (index: number) => {
  const { calculationSnapshotJson, grossAmount, incomeTaxAmount, insuranceAmount, jurisdiction, netAmount, otherDeductionAmount, reimbursementAmount } = item(index);
  return {
    driverId: driverId(index), id: uuid(1600 + index), issuedAt: "2026-12-04T02:00:00Z", issuedBy: uuid(1), payrollItemId: itemId(index),
    pdfSha256: "0", pdfUri: `/api/payslips/${uuid(1600 + index)}/pdf`, rendererVersion: "1",
    snapshotJson: JSON.stringify({
      calculation: {
        availability: "AVAILABLE", grossAmount, jurisdiction, netAmount, otherDeductionAmount, policyVersion: 2, reimbursementAmount, workerClassification: "EMPLOYEE",
        ...JSON.parse(calculationSnapshotJson),
      },
      currency: "VND", employeeName: NAMES[index], incomeTaxAmount, insuranceAmount, periodEnd: "2026-11-30", periodStart: "2026-11-01",
    }),
  };
};
export const payslipId = payslipOf(0).id;

type Payment = Record<string, unknown> & { id: string; payrollItemId: string };

/** Lệnh đổi trạng thái thật sự đổi bảng lương mẫu, để đi hết các bước trong một bài kiểm thử. */
export const payrollApi = (run = payrollRun()): AppApi => {
  const payments: Payment[] = [];
  const command = (status: string, changes: Record<string, unknown> = {}) => () => raw(Object.assign(run, { status, ...changes }));
  return {
    "GET /api/driver-settlements": ({ query }) => listPage(settlements().filter(({ payPeriodId }) => !query.payPeriodId || payPeriodId === query.payPeriodId)),
    "GET /api/pay-periods": () => listPage(periods()),
    "GET /api/payroll/items/:id/payments": ({ params: { id } }) => raw(payments.filter(({ payrollItemId }) => payrollItemId === id)),
    "GET /api/payroll/reconciliation-cases": () => raw({
      content: [{
        amount: 6_212_000, caseEventId: uuid(1701), currency: "VND", occurredAt: "2026-12-05T04:00:00Z", outcome: "UNKNOWN", paymentId: uuid(1702),
        paymentStatus: "RECONCILIATION_REQUIRED", providerKey: "Vietcombank", providerReference: "VCB20261205118842", reason: "PAYMENT_LATE_OUTCOME_REQUIRES_RECONCILIATION",
        sourceKey: "callback",
      }],
      number: 0, size: 20, totalElements: 1,
    }),
    "GET /api/payroll/runs/:id": ({ params: { id } }) => (id === run.id ? raw(run) : failure(400, "BAD_REQUEST", "Payroll run not found")),
    "GET /api/payslips/:id": ({ params: { id } }) => {
      const index = NAMES.findIndex((_, position) => payslipOf(position).id === id);
      return index < 0 ? failure(404, "NOT_FOUND") : raw(payslipOf(index));
    },
    "POST /api/payroll/items/:id/payments": ({ body, params: { id } }) => {
      const target = run.items.find((row) => row.id === id);
      if (!target) return failure(404, "NOT_FOUND");
      Object.assign(target, { status: "PAYMENT_PENDING" });
      run.status = "PAYMENT_SCHEDULED";
      const payment = {
        amount: target.netAmount, attemptNumber: payments.length + 1, currency: "VND", failureCode: null, failureMessage: null, id: uuid(1800 + payments.length),
        idempotencyKey: String(body.idempotencyKey), paymentMethod: body.paymentMethod, payrollItemId: id, providerKey: body.providerKey, providerReference: null,
        reconciledAt: null, scheduledAt: "2026-12-05T02:00:00Z", status: "SCHEDULED", submittedAt: null, succeededAt: null,
      };
      payments.push(payment);
      return raw(payment);
    },
    "POST /api/payroll/payments/:id/dispatch": ({ params: { id } }) =>
      raw(Object.assign(payments.find((row) => row.id === id) ?? {}, { providerReference: "VCB20261205118842", status: "PROCESSING" })),
    "POST /api/payroll/runs/:id/approve": command("APPROVED", { approvedAt: "2026-12-03T07:00:00Z" }),
    "POST /api/payroll/runs/:id/lock": command("LOCKED", { lockedAt: "2026-12-04T02:00:00Z" }),
    "POST /api/payroll/runs/:id/payslips": () => raw(NAMES.map((_, index) => payslipOf(index))),
    "POST /api/payroll/runs/:id/recalculate": command("CALCULATED"),
    "POST /api/payroll/runs/:id/submit-review": command("IN_REVIEW"),
    "POST /api/payroll/runs/calculate": command("CALCULATED"),
  };
};

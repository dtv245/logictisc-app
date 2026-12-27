/** Dữ liệu mẫu của hồ sơ tài xế: giấy tờ, nhân sự, ca làm, vi phạm, tai nạn và quyết toán. */
import { at, failure, paged, uuid, type AppApi } from "./appApi";
import { day, driversApi, record } from "./fleetApi";
import { tripsApi, trips } from "./tripsApi";

/** Nguyễn Văn An: đang rảnh, giữ xe 51C-482.16. */
export const AN = uuid(53);

const paper = (n: number, extra: object) => ({ ...record(n, AN), ...extra });

export const papersOf = () => ({
  certifications: [
    paper(612, { type: "DANGEROUS_GOODS", name: "Vận chuyển hàng nguy hiểm", issuedDate: "2026-03-10", expiryDate: "2027-12-03", issuer: "Cục Đường bộ", expiryStatus: "VALID" }),
    paper(613, { type: "SAFETY", name: "Tập huấn an toàn", issuedDate: "2026-01-20", expiryDate: null, issuer: "Công ty", expiryStatus: null }),
  ],
  contracts: [
    paper(614, { contractNumber: "HD-2024-031", contractType: "INDEFINITE", signedDate: "2024-03-01", effectiveDate: "2024-03-02", expiryDate: null, terminationDate: null, terminationReason: null, expiryStatus: null }),
  ],
  insurances: [
    paper(615, {
      socialInsuranceNumber: "****7720", healthInsuranceCardNumber: "****7720", registeredClinic: "Bệnh viện Thủ Đức", participationStartDate: "2023-05-02",
      participationEndDate: null, socialInsuranceStatus: "Đang đóng", healthInsuranceStatus: "Đang đóng", unemploymentInsuranceStatus: "Đang đóng",
      insuredSalary: 6_000_000, healthInsuranceExpiryDate: day(300), note: null, expiryStatus: "VALID",
    }),
  ],
});

const people = {
  "bank-accounts": [paper(616, { bankName: "Vietcombank, Thủ Đức", accountNumber: "****0915", accountHolderName: "NGUYEN VAN AN", primary: true })],
  dependents: [
    paper(617, { fullName: "Nguyễn Minh Khôi", relationship: "Con", dateOfBirth: "2016-09-04", nationalIdNumber: null, taxCode: "****2204", deductionStartDate: "2023-03-01", deductionEndDate: null }),
    paper(618, { fullName: "Nguyễn Thị Hoa", relationship: "Mẹ", dateOfBirth: "1961-02-11", nationalIdNumber: "****3310", taxCode: null, deductionStartDate: "2024-01-01", deductionEndDate: null }),
  ],
  "emergency-contacts": [
    paper(619, { fullName: "Trần Thị Mai", relationship: "Vợ", phoneNumber: "0933 204 881", address: "12 Đường số 5, Thủ Đức", primary: true }),
    paper(620, { fullName: "Nguyễn Văn Bình", relationship: "Em trai", phoneNumber: "0938 712 006", address: null, primary: false }),
  ],
};

const safety = {
  accidents: [
    {
      id: uuid(622), driverId: AN, truckId: uuid(3), tripId: uuid(308), accidentType: "Va quẹt khi lùi", severity: "Nhẹ", accidentDateTime: "2025-08-05T03:20:00Z",
      latitude: 10.001, longitude: 105.785, address: "Kho Cái Răng, Cần Thơ", description: null, weatherConditions: null, roadConditions: null, anyInjuries: false,
      numberOfInjuries: null, injuryDescription: null, vehicleDamaged: true, vehicleDamageDescription: "Móp cản sau", estimatedDamageCost: 3_200_000,
      vehicleDrivable: true, policeReportFiled: false, policeReportNumber: null, insuranceNotified: true, insuranceNotifiedAt: "2025-08-05T06:00:00Z",
      insuranceClaimNumber: "BT-118", status: "CLOSED", documentIds: [],
    },
  ],
  violations: [
    paper(621, { violationDate: "2026-10-12T02:15:00Z", violationType: "Dừng đỗ sai quy định", description: "Quốc lộ 1, Bến Lức", fineAmount: 800_000, fineCurrency: "VND", tripId: null, resolutionStatus: "RESOLVED" }),
  ],
};

const profile = {
  ...record(630, AN), dateOfBirth: "1988-04-17", gender: "MALE", nationality: "Việt Nam", maritalStatus: "MARRIED", educationLevel: "Trung học phổ thông",
  hometown: "Tân Trụ, Long An", nationalIdNumber: "****4821", nationalIdIssuedDate: "2021-05-12", nationalIdIssuedPlace: "Cục Cảnh sát QLHC về TTXH",
  personalTaxCode: "****6614", permanentAddress: "Ấp 3, xã Tân Phước Tây, Tân Trụ, Long An", temporaryAddress: "12 Đường số 5, Thủ Đức", avatarUrl: null,
};

const shift = (daysAgo: number, hours: [from: number, to: number | null], place: string, extra: object = {}) => {
  const date = day(-daysAgo);
  const time = (hour: number) => `${date}T${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.round((hour % 1) * 60)).padStart(2, "0")}:00+07:00`;
  const [from, to] = hours;
  const net = to === null ? 0 : (to - from) * 60 - 60;
  return {
    id: uuid(640 + daysAgo), driverId: AN, workDate: date, status: to === null ? "OPEN" : "COMPLETED", source: "DRIVER_SELF", checkInAt: time(from),
    checkInLatitude: null, checkInLongitude: null, checkInLocation: place, checkInNote: null, checkOutAt: to === null ? null : time(to), checkOutLatitude: null,
    checkOutLongitude: null, checkOutLocation: to === null ? null : place, checkOutNote: null, truckId: uuid(3), truckNumber: "51C-482.16", tripId: null,
    grossMinutes: net + 60, breakMinutes: 60, netWorkMinutes: net, regularMinutes: Math.min(net, 480), overtimeMinutes: Math.max(0, net - 480),
    standardShiftMinutes: 480, elapsedMinutes: null, isAdjusted: false, version: 2, adjustments: [],
    breaks: [{ id: uuid(660 + daysAgo), breakType: "MEAL", startedAt: time(from + 4), endedAt: time(from + 5), durationMinutes: 60, latitude: null, longitude: null, note: null, open: false }],
    ...extra,
  };
};

export const shifts = () => [
  shift(0, [0.1, null], "Thạnh Mỹ Lợi", { breaks: [], breakMinutes: 0 }),
  shift(1, [8, 17], "Bãi Sóng Thần"),
  shift(2, [6.75, 16.25], "Bãi Sóng Thần", {
    isAdjusted: true,
    adjustments: [{ id: uuid(680), requestType: "EDIT_TIME", status: "APPROVED", reason: "Quên chấm giờ ra", requestedAt: at(-40) }],
  }),
  shift(3, [7, 13], "Kho Cát Lái"),
];

const timeline = (query: Record<string, string>, driverId: string) => {
  const rows = (driverId === AN ? shifts() : []).filter(({ workDate }) => workDate >= query.from && workDate <= query.to);
  const total = (key: "breakMinutes" | "grossMinutes" | "netWorkMinutes" | "overtimeMinutes" | "regularMinutes") => rows.reduce((sum, row) => sum + row[key], 0);
  return {
    activeShift: null, driverId, driverName: "", fromDate: query.from, toDate: query.to, timezone: query.timezone, shifts: rows,
    summary: {
      activeShifts: rows.filter(({ status }) => status === "OPEN").length, completedShifts: rows.filter(({ status }) => status === "COMPLETED").length, totalBreakMinutes: total("breakMinutes"), totalGrossMinutes: total("grossMinutes"),
      totalNetWorkMinutes: total("netWorkMinutes"), totalOvertimeMinutes: total("overtimeMinutes"), totalRegularMinutes: total("regularMinutes"), totalShifts: rows.length,
    },
  };
};

const settlement = (n: number, status: string, gross: number, deduction: number) => ({
  id: uuid(690 + n), settlementNumber: `QT-00${n}`, driverId: AN, driverName: "Nguyễn Văn An", payPeriodId: uuid(695 + n), payPeriodCode: `2026-12-${n}`,
  settlementType: "ORIGINAL", status, currency: "VND", grossEarnings: gross, reimbursementAmount: 0, deductionAmount: deduction, settlementNet: gross - deduction,
  calculatedAt: at(-20), approvedAt: null, lockedAt: null,
});

/** `extra` ghi đè từng đường dẫn, ví dụ để giả lập lỗi. */
export const driverProfileApi = (extra: AppApi = {}): AppApi => {
  const base = driversApi();
  const only = (rows: object[]) => ({ params }: { params: Record<string, string> }) => paged(params.id === AN ? rows : []);
  const month = [
    ...trips(),
    { id: uuid(309), version: 4, number: 309, name: "Sóng Thần đi Củ Chi", status: "COMPLETED", truckId: uuid(3), truckNumber: "51C-482.16", totalDistance: 26, plannedDistanceMiles: 26, actualDistanceMiles: 26.7, loadedMiles: 21.7, emptyMiles: 5, dispatchedAt: at(-100), completedAt: at(-94.5), createdAt: at(-120) },
    { id: uuid(305), version: 4, number: 305, name: "Cát Lái đi Vũng Tàu", status: "COMPLETED", truckId: uuid(3), truckNumber: "51C-482.16", totalDistance: 61, plannedDistanceMiles: 61, actualDistanceMiles: 61.5, loadedMiles: 57.8, emptyMiles: 3.7, dispatchedAt: at(-150), completedAt: at(-141.9), createdAt: at(-170) },
  ];
  return {
    ...base,
    "GET /api/trips": tripsApi(month)["GET /api/trips"],
    "GET /api/drivers/:id/profile": ({ params }) => (params.id === AN ? profile : failure(404, "NOT_FOUND")),
    "GET /api/drivers/:id/profile/sensitive": { ...profile, nationalIdNumber: "079088004821", personalTaxCode: "8415906614" },
    ...Object.fromEntries(
      Object.entries({ ...papersOf(), ...people, ...safety }).map(([key, rows]) => [`GET /api/drivers/:id/${key}`, only(rows)]),
    ),
    "GET /api/drivers/:id/attendance/timeline": ({ params, query }) => timeline(query, params.id),
    "GET /api/driver-settlements": [settlement(2, "VALIDATION_REQUIRED", 4_540_400, 1_000_000), settlement(1, "LOCKED", 3_962_000, 0)],
    "GET /api/pay-periods": [
      { id: uuid(697), periodCode: "2026-12-2", startDate: "2026-12-16", endDate: "2026-12-31", status: "OPEN" },
      { id: uuid(696), periodCode: "2026-12-1", startDate: "2026-12-01", endDate: "2026-12-15", status: "CLOSED" },
    ],
    "GET /api/driver-pay-policies": [{
      id: uuid(699), policyCode: "KM", name: "Tiền km 2026", driverId: null, payMethod: "PER_MILE", perMileRate: 4506.16, perLoadRate: null, hourlyRate: null,
      dailyRate: null, flatRate: null, revenuePercentage: null, mileageBasis: "PLANNED_ALL_MILES", revenueBasis: null, detentionRate: null, detentionFreeMinutes: null,
      detentionBlockMinutes: null, layoverRate: null, stopPayRate: 150_000, currency: "VND", effectiveFrom: "2026-07-01", effectiveTo: null, policyVersion: 1, active: true,
    }],
    ...extra,
  };
};

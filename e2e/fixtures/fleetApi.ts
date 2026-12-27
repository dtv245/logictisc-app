/** Dữ liệu mẫu của nhóm Đội xe: xe, giấy tờ xe và kho bãi. */
import { at, failure, paged, uuid, type AppApi } from "./appApi";
import { drivers as baseDrivers, trips, tripsApi, trucks as baseTrucks } from "./tripsApi";

export const day = (days: number) => at(days * 24).slice(0, 10);

const MODELS = [
  ["Isuzu", "NQR75", 2020, "RLENQR75L7201170"], ["Hino", "FC", 2020, "RLHFC9JL7L1003057"], ["Hino", "FC", 2022, "RLHFC9JP7N1004821"],
  ["Hyundai", "N250", 2023, "RLUN250P7P0006492"], ["Isuzu", "FRR90", 2021, "RLEFRR90M7100733"], ["Hino", "FG", 2017, "RLHFG8JM7H1002904"],
  ["Hyundai", "Mighty", 2019, null],
] as const;

export const trucks = () => baseTrucks().map((truck, index) => {
  const [make, model, year, vin] = MODELS[index];
  return { ...truck, make, model, year, vin, ...(index === 0 ? { secondaryDriverId: uuid(54), secondaryDriverName: "Đỗ Mạnh Hùng" } : {}) };
});

const site = (n: number, name: string, city: string, state: string, latitude: number, longitude: number) => ({
  id: uuid(800 + n), name, code: `VNK0${n}`, countryCode: "VN", type: "INLAND_DEPOT", addressLine1: "", addressCity: city, addressState: state,
  addressCountry: "VN", latitude, longitude, workingHoursOpen: "07:00", workingHoursClose: "18:00",
});

export const terminals = () => [
  site(1, "Bãi xe Sóng Thần", "Dĩ An", "Bình Dương", 10.8405, 106.7440),
  site(2, "Kho Cát Lái", "Thủ Đức", "Hồ Chí Minh", 10.7725, 106.7895),
  site(3, "Kho Củ Chi", "Củ Chi", "Hồ Chí Minh", 10.9750, 106.4940),
];

const paper = (n: number, truckId: string, description: string, expiryDate: string, expiryStatus: string) => ({
  id: uuid(900 + n), ownerType: "TRUCK", fileName: `giay-to-${n}.pdf`, originalFileName: `giay-to-${n}.pdf`, contentType: "application/pdf",
  fileSizeBytes: 184_000, type: "inspection", status: "active", description, truckId, expiryDate, expiryStatus,
});

export const papers = () => [
  paper(1, uuid(6), "Bảo hiểm trách nhiệm dân sự", day(200), "VALID"),
  paper(2, uuid(6), "Đăng kiểm", day(-4), "EXPIRED"),
  paper(3, uuid(2), "Phù hiệu xe tải", day(15), "EXPIRING_SOON"),
];

export const trucksApi = (rows = trucks()): AppApi => ({
  ...tripsApi(trips()),
  "GET /api/trucks": ({ query: { search, status, type } }) =>
    paged(rows.filter((truck) => (!status || truck.status === status) && (!type || truck.type === type)
      && (!search || truck.number.toLowerCase().includes(search.toLowerCase())))),
  "GET /api/trucks/:id": ({ params }) => rows.find((truck) => truck.id === params.id) ?? failure(404, "NOT_FOUND"),
  "POST /api/trucks": ({ body }) => ({ ...rows[2], ...body, id: uuid(3) }),
  "PUT /api/trucks/:id": ({ body, params }) => ({ ...rows.find((truck) => truck.id === params.id), ...body, version: 2 }),
  "GET /api/terminals": paged(terminals()),
  "GET /api/documents": ({ query: { truckId } }) => paged(papers().filter((item) => !truckId || item.truckId === truckId)),
});

const PEOPLE = [
  ["Võ Thành", "Đạt", "0938 204 415", "dat@example.invalid"], ["Phạm Văn", "Dũng", "0908 771 350", "dung@example.invalid"],
] as const;

export const drivers = () => [
  ...baseDrivers,
  ...PEOPLE.map(([firstName, lastName, phoneNumber, email], index) => ({
    ...baseDrivers[0], email, firstName, fullName: `${firstName} ${lastName}`, id: uuid(55 + index), lastName, phone: phoneNumber, phoneNumber,
    userId: uuid(55 + index),
  })),
].map((driver) => ({
  ...driver, joinedDate: "2023-03-02", salaryType: "MONTHLY", salaryAmount: 6_000_000, salaryCurrency: "VND", roleId: null, roleName: "Tài xế",
  addressLine1: "12 Đường số 5", addressLine2: null, addressCity: "Thủ Đức", addressState: "Hồ Chí Minh", addressZipCode: null, addressCountry: "VN",
}));

const AVAILABILITY: Record<string, string> = {
  [uuid(51)]: "ON_TRIP", [uuid(52)]: "ON_TRIP", [uuid(53)]: "AVAILABLE", [uuid(54)]: "AVAILABLE", [uuid(55)]: "AVAILABLE", [uuid(56)]: "OFF_DUTY",
};

const EXPIRY: Record<string, [license: number, health: number]> = {
  [uuid(51)]: [320, 176], [uuid(52)]: [630, 64], [uuid(53)]: [960, 17], [uuid(54)]: [2700, 136], [uuid(55)]: [510, 124], [uuid(56)]: [-4, 240],
};
const statusOf = (days: number) => (days < 0 ? "EXPIRED" : days <= 30 ? "EXPIRING_SOON" : "VALID");
export const record = (n: number, driverId: string) => ({ id: uuid(n), driverId, active: true, createdAt: at(-9000), lastModifiedAt: at(-9000), documentId: null });

const shiftRow = (driverId: string, driverName: string, minutes: number, checkInHours: number | null) => ({
  driverId, driverName, totalShifts: minutes || checkInHours !== null ? 1 : 0, completedShifts: minutes && checkInHours === null ? 1 : 0,
  activeShifts: checkInHours === null ? 0 : 1, totalGrossMinutes: minutes, totalBreakMinutes: 0, totalNetWorkMinutes: minutes,
  totalRegularMinutes: Math.min(minutes, 480), totalOvertimeMinutes: Math.max(0, minutes - 480),
  activeShiftStatus: checkInHours === null ? null : "OPEN", activeShiftCheckInAt: checkInHours === null ? null : at(checkInHours),
});

const attendance = () => [
  shiftRow(uuid(51), "Trần Quốc Bảo", 245, -4.1), shiftRow(uuid(52), "Lê Minh Tuấn", 278, -4.6), shiftRow(uuid(53), "Nguyễn Văn An", 92, -1.5),
  shiftRow(uuid(54), "Đỗ Mạnh Hùng", 0, null), shiftRow(uuid(55), "Võ Thành Đạt", 310, null), shiftRow(uuid(56), "Phạm Văn Dũng", 0, null),
];

/** Như backend: chỉ có giấy còn hạn, hết hạn trước đứng trước. */
const expiring = ({ days: within, type: wanted }: Record<string, string>) => Object.entries(EXPIRY).flatMap(([driverId, [license, health]], index) =>
  ([["LICENSE", license], ["HEALTH_CHECK", health], ...(driverId === uuid(53) ? [["LICENSE_MEDICAL_CERTIFICATE", 6] as const] : [])] as const)
    .filter(([type, days]) => days >= 0 && days <= Number(within) && (!wanted || type === wanted))
    .map(([type, days]) => ({
      itemId: uuid(700 + index), driverId, driverName: drivers().find(({ id }) => id === driverId)?.fullName ?? "", type, itemName: "", expiryDate: day(days), daysUntilExpiry: days, expiryStatus: statusOf(days),
    }))).sort((left, right) => left.daysUntilExpiry - right.daysUntilExpiry);

export const driversApi = (rows = drivers()): AppApi => ({
  ...trucksApi(),
  "GET /api/drivers": ({ query: { availability, search } }) => paged(rows.filter((driver) =>
    (!availability || AVAILABILITY[driver.id] === availability) && (!search || driver.fullName.toLowerCase().includes(search.toLowerCase())))),
  "GET /api/drivers/expiring": ({ query }) => paged(rows.length ? expiring(query) : []),
  "GET /api/drivers/attendance/overview": paged(rows.length ? attendance() : []),
  "GET /api/drivers/:id": ({ params }) => rows.find((driver) => driver.id === params.id) ?? failure(404, "NOT_FOUND"),
  "GET /api/drivers/:id/operational-status": ({ params }) => (AVAILABILITY[params.id] ? {
    driverId: params.id, availability: AVAILABILITY[params.id], defaultVehicleId: null, currentTripId: null, leaveBalanceDays: 9,
    lastKnownLatitude: 10.7801, lastKnownLongitude: 106.7702, lastKnownAt: at(-0.1), createdAt: at(-900), lastModifiedAt: at(-1),
  } : failure(404, "NOT_FOUND")),
  "GET /api/drivers/:id/licenses": ({ params }) => paged([{
    ...record(600, params.id), licenseNumber: "******4821", licenseClass: "C", endorsements: null, issuingCountry: "VN", issuingRegion: null,
    issuedDate: "2019-08-14", expiryDate: day(EXPIRY[params.id][0]), expiryStatus: statusOf(EXPIRY[params.id][0]), medicalCertificateExpiryDate: null,
    issuedPlace: "Sở GTVT TP.HCM", remainingPoints: 12, frontImageDocumentId: null, backImageDocumentId: null, medicalCertificateExpiryStatus: null,
  }]),
  "GET /api/drivers/:id/health-checks": ({ params }) => paged([{
    ...record(601, params.id), checkedDate: "2026-01-12", expiryDate: day(EXPIRY[params.id][1]), facility: "Bệnh viện Thủ Đức", conclusion: "FIT",
    expiryStatus: statusOf(EXPIRY[params.id][1]),
  }]),
});

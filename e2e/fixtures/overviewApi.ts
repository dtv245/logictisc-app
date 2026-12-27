/** Backend giả của màn Tổng quan: chấm công hôm nay, giấy tờ, sự cố, thông báo và các báo cáo trong tháng. */
import { at, paged, uuid, type AppApi } from "./appApi";
import { dispatchApi, loadId, suggestion } from "./dispatchApi";
import { orders } from "./ordersApi";

/** Đơn 1025 được đề xuất cho một xe đang trống. */
const suggested = suggestion(1, { loadId: loadId(1025), truckId: uuid(4), truckNumber: "51D-064.92", driverId: uuid(54), driverName: "Đỗ Mạnh Hùng" });

const metric = (value: number, extra: object = {}) => ({ availability: "AVAILABLE", unit: "VND", value, ...extra });
const noData = { availability: "UNAVAILABLE", value: null, reason: "Chưa có dữ liệu" };

const shift = (n: number, driverName: string, minutes: number, extra: object = {}) => ({
  driverId: uuid(50 + n), driverName, totalShifts: 1, completedShifts: 0, activeShifts: 1,
  totalGrossMinutes: minutes, totalBreakMinutes: 0, totalNetWorkMinutes: minutes, totalRegularMinutes: minutes, totalOvertimeMinutes: 0,
  activeShiftStatus: "OPEN", activeShiftCheckInAt: at(-minutes / 60), ...extra,
});
const attendance = [
  shift(1, "Trần Quốc Bảo", 245),
  shift(2, "Lê Minh Tuấn", 278),
  shift(3, "Nguyễn Văn An", 92),
  shift(4, "Đỗ Mạnh Hùng", 0, { totalShifts: 0, activeShifts: 0, activeShiftStatus: null, activeShiftCheckInAt: null }),
  shift(5, "Võ Thành Đạt", 1010, { activeShiftCheckInAt: at(-17) }),
];

const day = (days: number) => at(days * 24).slice(0, 10);
const expiring = [
  { itemId: "x1", driverId: uuid(53), driverName: "Nguyễn Văn An", type: "LICENSE", itemName: "", expiryDate: day(5), daysUntilExpiry: 5, expiryStatus: "EXPIRING_SOON" },
  { itemId: "x2", driverId: uuid(56), driverName: "Phạm Văn Dũng", type: "HEALTH_CHECK", itemName: "", expiryDate: day(12), daysUntilExpiry: 12, expiryStatus: "EXPIRING_SOON" },
];

const notifications = [
  { id: "n1", title: "Chuyến 310 trễ hẹn", message: "Dự kiến tới Mỹ Tho sau giờ hẹn", isRead: false, createdDate: at(-0.1), severity: "HIGH", eventType: "LOAD_DELIVERY_RISK" },
  { id: "n2", title: "Đã giao đơn 1022", message: "Kho Vũng Tàu đã ký nhận", isRead: true, createdDate: at(-1.4), severity: "INFO", eventType: "GENERAL" },
];

const TREND = [
  { cost: 508, onTime: 91, revenue: 640 }, { cost: 551, onTime: 89, revenue: 705 }, { cost: 548, onTime: 92, revenue: 690 },
  { cost: 590, onTime: 90, revenue: 742 }, { cost: 604, onTime: 93, revenue: 768 }, { cost: 372, onTime: 94, revenue: 486 },
];
const MILLION = 1_000_000;
/** Tháng này ở cuối bảng; báo cáo của tháng trước dùng số cùng kỳ. */
const isThisMonth = (from: string) => new Date(from).getMonth() === new Date().getMonth();
const monthIndex = (month: number) => 5 - ((new Date().getMonth() + 1 - month + 12) % 12);

const customers = [
  [9001, "Minh Phát", 142], [9003, "Nội thất Gia Hưng", 98], [9004, "Nhựa Đại Thành", 76], [9002, "Điện máy Tân Long", 61], [9005, "Dược Hòa Bình", 44],
] as const;
const costs = [["FUEL", 164], ["DRIVER_PAY", 121], ["TOLL", 41], ["MAINTENANCE", 32], ["OTHER", 14]] as const;
const aging = [["current", 212], ["days1To30", 64], ["days31To60", 28], ["days61To90", 0], ["over90", 9], ["noDueDate", 0]] as const;
const lanes = [
  ["Bình Dương", "Cần Thơ", 18, 122, 84, 113.7], ["Đồng Nai", "Tiền Giang", 14, 61, 49, 63.4], ["Hồ Chí Minh", "Bình Dương", 22, 52, 46, 36], ["Hồ Chí Minh", "Bà Rịa - Vũng Tàu", 9, 38, null, 60.9],
] as const;

export const reportsApi = (): AppApi => ({
  "GET /api/reports/costs/by-category": ({ query: { from } }) => ({
    currency: "VND", totalCost: metric((isThisMonth(from) ? 372 : 348) * MILLION),
    categories: costs.map(([category, value]) => ({ category, currentTotal: metric(value * MILLION), currentRowCount: 3 })),
  }),
  "GET /api/reports/customers/concentration": ({ query: { from } }) => ({
    currency: "VND", totalRevenue: metric((isThisMonth(from) ? 486 : 432) * MILLION),
    rows: customers.map(([id, customerName, value]) => ({ customerId: loadId(id), customerName, revenue: metric(value * MILLION), invoiceCount: 4 })),
  }),
  "GET /api/reports/executive-summary": ({ query: { from } }) => ({
    loadedMilesPct: metric(isThisMonth(from) ? 82.4 : 80.1, { denominator: 5033, numerator: 4147, unit: "PERCENT" }), difotPct: noData,
  }),
  "GET /api/reports/financials/monthly": ({ query: { month } }) => {
    const point = TREND[monthIndex(Number(month))];
    return { currency: "VND", totalRevenue: point.revenue * MILLION, approvedExpenses: point.cost * MILLION };
  },
  "GET /api/reports/operations/on-time-delivery": ({ query: { from } }) => {
    const { onTime } = TREND[monthIndex(new Date(from).getMonth() + 1)];
    return { totalEligibleLoads: 100, onTimeLoads: onTime, lateLoads: 100 - onTime };
  },
  "GET /api/reports/operations/delays": { totalLateLoads: 6, averageDelayMinutes: 48, maxDelayMinutes: 130 },
  "GET /api/reports/operations/transit-time": { averageTransitMinutes: 252 },
  "GET /api/reports/profitability/by-lane": lanes.map(([originState, destinationState, loadCount, revenue, cost, miles]) => ({
    currency: "VND", originState, destinationState, loadCount, totalRevenue: revenue * MILLION,
    totalCost: cost === null ? null : cost * MILLION, totalMiles: miles * loadCount,
  })),
  "GET /api/reports/drivers/ranking": {
    isMock: false,
    drivers: [
      { rank: 1, driverId: uuid(53), driverName: "Nguyễn Văn An", score: 94, completedLoads: 21, totalMiles: 2610, onTimePercent: 98, revenue: 96 * MILLION },
      { rank: 2, driverId: uuid(52), driverName: "Lê Minh Tuấn", score: 90, completedLoads: 19, totalMiles: 2205, onTimePercent: 95, revenue: 84 * MILLION },
      { rank: 3, driverId: uuid(51), driverName: "Trần Quốc Bảo", score: 81, completedLoads: 17, totalMiles: 1980, onTimePercent: 86, revenue: 71 * MILLION },
    ],
  },
  "GET /api/reports/receivables/aging": {
    currency: "VND", outstandingTotal: metric(313 * MILLION), overdueTotal: metric(101 * MILLION), dsoDays: metric(34, { unit: "DAYS" }),
    buckets: aging.map(([id, value]) => ({ id, amount: metric(value * MILLION) })),
  },
});

export const overviewApi = (): AppApi => ({
  ...dispatchApi({ pending: [suggested] }),
  "GET /api/drivers/attendance/overview": paged(attendance),
  "GET /api/drivers/expiring": paged(expiring),
  "GET /api/loads/dispatch-board/risk": paged([{
    load: orders()[2], unassignedTruck: false,
    riskReasons: [{ code: "OPEN_EXCEPTION", exceptionId: uuid(701), exceptionType: "DAMAGE", detectedAt: at(-2.5), exceptionReason: "Rách bao 2 kiện khi bốc hàng", message: "" }],
  }]),
  "GET /api/notifications": paged(notifications),
  "GET /api/notifications/unread-count": { count: 1 },
  ...reportsApi(),
});

/** Ngày đầu tiên của công ty: chưa có xe, đơn hay tài xế nào. */
export const emptyOverviewApi = (): AppApi => ({
  "GET /api/ai/dispatch/pending": [],
  "GET /api/reports/profitability/by-lane": [],
});

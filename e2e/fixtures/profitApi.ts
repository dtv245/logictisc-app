/** Dữ liệu mẫu của màn Lợi nhuận: năm đơn, một đơn lỗ, một đơn chưa đủ chi phí, một đơn chưa có hóa đơn. */
import { at, type AppApi } from "./appApi";
import { ordersApi, orders } from "./ordersApi";

const id = (n: number) => `00000000-0000-4000-8000-00000000${n}`;

/** Đơn 1022 giao ở Tây Ninh là đơn lỗ. */
const profitLoads = () =>
  orders().map((order) =>
    order.number === 1022
      ? { ...order, originAddressCity: "Cát Lái", originAddressState: "TP.HCM", destinationAddressCity: "Trảng Bàng", destinationAddressState: "Tây Ninh", requestedPickupDate: at(-24 * 9) }
      : order);

type Costs = Partial<Record<"DRIVER" | "FUEL" | "OTHER" | "PERMIT" | "TOLL", number>>;

const cost = (key: string, category: string, amount: number) => ({
  allocationMethod: null, amount, behavior: category === "OTHER" ? "UNCLASSIFIED" : "VARIABLE", category, costBasis: "ACTUAL",
  costId: `${key}-${category}`, currency: "VND", reason: null, sourceId: null, sourceType: "MANUAL", tripId: null,
});
const classification = (key: string, costs: Costs, tripCosts: readonly object[] = []) => ({
  costs: Object.entries(costs).map(([category, amount]) => cost(key, category, amount)), unallocatedTripCosts: tripCosts,
});
const sum = (costs: Costs) => Object.values(costs).reduce((total, value) => total + value, 0);

const loadRow = (n: number, revenue: number, quoted: number, costs: Costs) => ({
  loadId: id(n), loadNumber: String(n), currency: "VND", quotedRevenue: quoted, actualInvoicedRevenue: revenue, actualCost: sum(costs),
  costClassification: classification(String(n), costs),
});

export const loadProfits = () => [
  loadRow(1024, 7_900_000, 7_900_000, { DRIVER: 1_100_000, FUEL: 2_450_000, TOLL: 620_000 }),
  loadRow(1026, 6_800_000, 6_800_000, { DRIVER: 1_100_000, FUEL: 2_300_000, PERMIT: 200_000, TOLL: 600_000 }),
  loadRow(1021, 3_500_000, 3_500_000, { FUEL: 980_000, TOLL: 180_000 }),
  loadRow(1022, 2_100_000, 2_100_000, { DRIVER: 650_000, FUEL: 1_320_000, TOLL: 260_000 }),
  loadRow(1018, 0, 1_200_000, { FUEL: 150_000 }),
];

const truckRow = (truckId: string | null, truckNumber: string, loadCount: number, totalRevenue: number, costs: Costs) => ({
  truckId, truckNumber, currency: "VND", loadCount, totalRevenue, totalCost: sum(costs), costClassification: classification(truckNumber, costs),
});
const laneRow = (originState: string, destinationState: string, loadCount: number, totalRevenue: number, costs: Costs) => ({
  originState, destinationState, currency: "VND", loadCount, totalRevenue, totalCost: sum(costs),
  costClassification: classification(`${originState}-${destinationState}`, costs),
});

/** `extra` ghi đè từng đường dẫn, ví dụ để giả lập lỗi. */
export const profitApi = (extra: AppApi = {}): AppApi => ({
  ...ordersApi(profitLoads()),
  "GET /api/reports/profitability/by-load": ({ query: { loadId } }) => loadProfits().filter((row) => !loadId || row.loadId === loadId),
  "GET /api/reports/profitability/by-truck": [
    truckRow(id(9201), "51D-117.03", 2, 10_300_000, { DRIVER: 1_750_000, FUEL: 3_770_000, TOLL: 880_000 }),
    truckRow(id(9202), "60C-305.77", 2, 10_000_000, { DRIVER: 1_100_000, FUEL: 3_430_000, PERMIT: 200_000, TOLL: 780_000 }),
    truckRow(null, "UNALLOCATED", 1, 0, {}),
  ],
  "GET /api/reports/profitability/by-lane": [
    laneRow("BÌNH DƯƠNG", "CẦN THƠ", 2, 14_700_000, { DRIVER: 2_200_000, FUEL: 4_750_000, PERMIT: 200_000, TOLL: 1_220_000 }),
    laneRow("ĐỒNG NAI", "TIỀN GIANG", 1, 3_500_000, { FUEL: 980_000, TOLL: 180_000 }),
    laneRow("TP.HCM", "TÂY NINH", 1, 2_100_000, { DRIVER: 650_000, FUEL: 1_320_000, TOLL: 260_000 }),
    laneRow("BÌNH DƯƠNG", "UNKNOWN", 1, 0, { FUEL: 150_000 }),
  ],
  ...extra,
});

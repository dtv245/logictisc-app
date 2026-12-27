/** Backend giả của màn Điều phối: đơn chờ xe, đề xuất đang chờ, lịch sử, và ba lệnh xếp, duyệt, từ chối. */
import { at, failure, paged, uuid, type AppApi } from "./appApi";
import { orders, ordersApi } from "./ordersApi";
import { trips, tripsApi, tripId } from "./tripsApi";

type Row = Record<string, unknown>;

export const loadId = (number: number) => `00000000-0000-4000-8000-00000000${number}`;
export const decisionId = (n: number) => uuid(8000 + n);
const sessionId = (n: number) => uuid(7000 + n);

const [base, draft] = orders() as Row[];
export const waitingLoads = (): Row[] => [
  { ...base, id: loadId(1025), number: 1025, name: "Thực phẩm khô", customerName: "Thực phẩm An Khang", weightLbs: 2645.55, volumeCuft: 158.92, originAddressCity: "Dĩ An", originAddressState: "Bình Dương", destinationAddressCity: "Ninh Kiều", destinationAddressState: "Cần Thơ", requestedPickupDate: at(2), requestedDeliveryDate: at(8) },
  base,
  draft,
];

const trucks: Row[] = [
  { id: uuid(3), number: "51C-482.16", licensePlate: "51C-482.16", status: "AVAILABLE", type: "BOX_TRUCK", vehicleCapacity: 8000, isHazmatPlacarded: false, adrEquipmentIsAdrCertified: false, mainDriverId: uuid(53), mainDriverName: "Nguyễn Văn An", currentLocationLatitude: 10.85, currentLocationLongitude: 106.76, version: 1 },
  { id: uuid(4), number: "51D-064.92", licensePlate: "51D-064.92", status: "AVAILABLE", type: "BOX_TRUCK", vehicleCapacity: 3500, isHazmatPlacarded: false, adrEquipmentIsAdrCertified: false, mainDriverId: uuid(54), mainDriverName: "Đỗ Mạnh Hùng", currentLocationLatitude: 10.8, currentLocationLongitude: 106.65, version: 1 },
];

export const suggestion = (n: number, extra: Row = {}): Row => ({
  decisionId: decisionId(n), loadId: loadId(1024), rank: 1, truckId: uuid(3), truckNumber: "51C-482.16", driverId: uuid(53), driverName: "Nguyễn Văn An",
  score: 74.7, confidence: "HIGH", status: "Suggested", tripId: null,
  reasoning: "Xe này gần điểm lấy nhất và đến trước giờ hẹn. Tài xế còn đủ giờ lái cho cả tuyến.",
  metrics: { deadheadMiles: 7.5, expectedMarginRatio: null, hosRemainingHours: 8.4, onTimeProbability: null }, ...extra,
});
const second = { rank: 2, truckId: uuid(4), truckNumber: "51D-064.92", driverId: uuid(54), driverName: "Đỗ Mạnh Hùng", score: 66.1, reasoning: "Xe ở xa hơn nhưng tài xế còn nhiều giờ lái.", metrics: { deadheadMiles: 21.1, hosRemainingHours: 9.5 } };

const EVIDENCE = [
  "Xe 60C-305.77 chưa có tọa độ vị trí hiện tại.",
  "Bản ghi HOS của tài xế Trần Quốc Bảo đã quá hạn (cập nhật lần cuối: 2026-12-20T08:00:00Z).",
].join(" ");

export interface DispatchFixture {
  /** Lệnh duyệt bị từ chối với câu này. */
  approveError?: string;
  /** Bằng lái của tài xế xe hạng 1 sắp hết hạn, thành một cảnh báo phải đọc. */
  licenseExpiring?: boolean;
  loads?: Row[];
  pending?: Row[];
  /** Kết quả của lệnh xếp xe; trống là không tìm được xe nào. */
  runResult?: Row[];
}

export interface DispatchCalls {
  approve?: string;
  reject?: Row;
  run?: Row;
}

export const dispatchApi = (
  { approveError, licenseExpiring = false, loads = waitingLoads(), pending: initial, runResult = [] }: DispatchFixture = {},
  calls: DispatchCalls = {},
): AppApi => {
  let pending = initial ?? [suggestion(1), suggestion(2, second)];
  const history: Row[] = [
    { id: sessionId(118), number: 118, status: "COMPLETED", startedAt: at(-0.3), instructions: null, summary: "Xe 51C-482.16 gần điểm lấy nhất.", modelUsed: "llama", decisionCount: 2, decisions: [suggestion(1), suggestion(2, second)] },
    { id: sessionId(117), number: 117, status: "COMPLETED", startedAt: at(-5), instructions: "Ưu tiên tài xế quen đường Cần Thơ", summary: "Đã tạo 1 đề xuất.", decisionCount: 1, decisions: [suggestion(3, { status: "Executed", loadId: loadId(1021), confidence: "DETERMINISTIC", tripId: tripId(310), score: 82.1 })] },
    { id: sessionId(116), number: 116, status: "COMPLETED", startedAt: at(-24), summary: "Đã tạo 1 đề xuất.", decisionCount: 1, decisions: [suggestion(4, { ...second, status: "Rejected", loadId: loadId(1022) })] },
    { id: sessionId(113), number: 113, status: "COMPLETED", startedAt: at(-48), summary: "Đã tạo 1 đề xuất.", decisionCount: 1, decisions: [suggestion(5, { status: "Failed", loadId: loadId(1022), score: 77.1 })] },
    { id: sessionId(112), number: 112, status: "COMPLETED", startedAt: at(-50), summary: `Chưa thể tạo đề xuất điều phối. ${EVIDENCE}`, decisionCount: 0, decisions: [] },
  ];
  const isSuggested = (id: unknown) => pending.some((item) => item.loadId === id);
  let hasRun = pending.length > 0;

  return {
    ...tripsApi(trips()),
    ...ordersApi([...loads, ...orders().slice(2)]),
    "GET /api/trips": tripsApi()["GET /api/trips"],
    "GET /api/trucks/:id": ({ params }) => trucks.find((truck) => truck.id === params.id) ?? failure(404, "NOT_FOUND"),
    "GET /api/loads/dispatch-board/unassigned": () => paged(loads.filter((load) => !load.assignedTruckId)),
    "GET /api/loads/dispatch-board/risk": paged([{ load: orders()[2], unassignedTruck: false, riskReasons: [] }]),
    "GET /api/ai/dispatch/pending": () => pending,
    "GET /api/ai/dispatch/sessions": () => paged(history.map((session) => ({ ...session, decisions: undefined }))),
    "GET /api/ai/dispatch/sessions/:id": ({ params }) => history.find((session) => session.id === params.id) ?? failure(404, "NOT_FOUND"),
    "POST /api/ai/loads/overview": () =>
      loads.map((load) => ({
        loadId: load.id, gapStatus: "CLEAN", blockingGapsCount: load.status === "DRAFT" ? 1 : 0, warningGapsCount: 0,
        dispatchStatus: isSuggested(load.id) ? "SUGGESTED" : "UNASSIGNED",
        latestSessionId: isSuggested(load.id) ? sessionId(118) : null,
        latestRunAt: hasRun && load.id === loadId(1024) ? at(-0.3) : null,
        capabilities: { canApprove: true, canReject: true, canRerun: true, canViewRuns: true },
      })),
    "GET /api/ai/gaps": ({ query: { loadId: id } }) => ({
      loadId: id, hasBlockingGaps: false, blockingCount: 0, warningCount: 1,
      gaps: hasRun && id === loadId(1024)
        ? [{ id: "g9", loadId: id, ruleCode: "DISPATCH_EVIDENCE_MISSING", fieldName: "dispatch_evidence", severity: "WARNING", status: "OPEN", questionTemplate: EVIDENCE, askCount: 0, maxAsks: 3 }]
        : [],
    }),
    "GET /api/drivers/:id/profile-summary": ({ params }) => {
      const valid = { hasActiveRecord: true, expiryStatus: "VALID" };
      const isExpiring = licenseExpiring && params.id === uuid(53);
      return {
        driverId: params.id, counts: {}, healthCheck: valid, contract: valid, healthInsurance: valid,
        license: isExpiring ? { hasActiveRecord: true, expiryStatus: "EXPIRING_SOON" } : valid,
        upcomingExpirations: isExpiring ? [{ itemId: "x1", driverId: params.id, driverName: "", type: "LICENSE", itemName: "", expiryDate: "2027-01-12", daysUntilExpiry: 16, expiryStatus: "EXPIRING_SOON" }] : [],
        upcomingExpirationsTruncated: false,
      };
    },
    "POST /api/ai/dispatch/runs": ({ body }) => {
      calls.run = body;
      hasRun = true;
      pending = [...pending.filter((item) => item.loadId !== body.loadId), ...runResult];
      return { sessionId: sessionId(119), sessionNumber: 119, status: "COMPLETED", runStatus: "SUCCESS", resultCode: runResult.length ? "GROQ_RERANKED" : "EVIDENCE_UNAVAILABLE", summary: EVIDENCE, suggestions: runResult };
    },
    "POST /api/ai/dispatch/decisions/:id/approve": ({ params }) => {
      calls.approve = params.id;
      const approved = pending.find((item) => item.decisionId === params.id);
      pending = pending.filter((item) => item !== approved);
      return approveError
        ? failure(409, "FEASIBILITY_FAILED", approveError)
        : { ...approved, status: "Executed", tripId: tripId(312) };
    },
    "POST /api/ai/dispatch/decisions/:id/reject": ({ body, params }) => {
      calls.reject = { id: params.id, ...body };
      const rejected = pending.find((item) => item.decisionId === params.id);
      pending = pending.filter((item) => item !== rejected);
      return { ...rejected, status: "Rejected" };
    },
  };
};

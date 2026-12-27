/** Dữ liệu mẫu của màn Kho bãi: bốn địa điểm như bản vẽ, xe đang đỗ và container. */
import { failure, paged, uuid, type AppApi } from "./appApi";
import { trucksApi } from "./fleetApi";

const site = (n: number, name: string, code: string, values: Record<string, unknown>) => ({
  id: uuid(800 + n), name, code, countryCode: "VN", type: "INLAND_DEPOT", notes: null, addressLine2: null, addressZipCode: "700000",
  addressCountry: "VN", workingHoursOpen: null, workingHoursClose: null, ...values,
});

export const SONG_THAN = uuid(801);
export const terminals = () => [
  site(1, "Sóng Thần", "VNSTN", { notes: "Bãi xe, trả xe cuối ngày", addressLine1: "KCN Sóng Thần 1", addressCity: "Dĩ An", addressState: "Bình Dương", latitude: 10.8405, longitude: 106.744, workingHoursOpen: "00:00:00", workingHoursClose: "23:59:00" }),
  site(2, "Kho Cát Lái", "VNCLI", { type: "SEA_PORT", notes: "Điểm lấy hàng cảng", addressLine1: "Nguyễn Thị Định", addressCity: "Thủ Đức", addressState: "TP.HCM", latitude: 10.7725, longitude: 106.7895, workingHoursOpen: "06:00:00", workingHoursClose: "22:00:00" }),
  site(3, "Kho Cái Răng", "VNCRG", { notes: "Điểm giao, khách Minh Phát", addressLine1: "KCN Hưng Phú", addressCity: "Cái Răng", addressState: "Cần Thơ", latitude: 10.001, longitude: 105.785, workingHoursOpen: "08:00:00", workingHoursClose: "20:00:00" }),
  site(4, "Kho Vũng Tàu", "VNVTG", { addressLine1: "Đường 30/4", addressCity: "Vũng Tàu", addressState: "Bà Rịa - Vũng Tàu", latitude: null, longitude: null }),
];

export const terminalsApi = (extra: AppApi = {}): AppApi => ({
  ...trucksApi(),
  "GET /api/terminals": ({ query: { search, type } }) =>
    paged(terminals().filter((terminal) =>
      (!type || terminal.type === type) && (!search || terminal.name.toLowerCase().includes(search.toLowerCase())))),
  "GET /api/terminals/:id": ({ params }) => terminals().find((terminal) => terminal.id === params.id) ?? failure(404, "NOT_FOUND"),
  "POST /api/terminals": ({ body }) => ({ ...body, id: SONG_THAN }),
  "PUT /api/terminals/:id": ({ body, params }) => ({ ...body, id: params.id }),
  "GET /api/containers": ({ query: { currentTerminalId } }) =>
    paged(currentTerminalId === SONG_THAN
      ? [
          { id: uuid(851), number: "MSCU1234567", isoType: "40HC", status: "loaded", grossWeight: 28_500, sealNumber: "SEAL-9876", currentTerminalId, notes: null, isLaden: true },
          { id: uuid(852), number: "TGHU7654321", isoType: "20GP", status: "empty", grossWeight: 2_200, sealNumber: null, currentTerminalId, notes: "Chờ trả hãng tàu", isLaden: false },
        ]
      : []),
  ...extra,
});

/** Dữ liệu mẫu của nhóm Đội xe: xe, giấy tờ xe và kho bãi. */
import { at, failure, paged, uuid, type AppApi } from "./appApi";
import { trips, tripsApi, trucks as baseTrucks } from "./tripsApi";

const day = (days: number) => at(days * 24).slice(0, 10);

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

/** Dữ liệu mẫu của màn Tài liệu: POD và giấy vận tải của đơn, giấy tờ xe, bằng lái tài xế. */
import { at, failure, paged, uuid, type AppApi } from "./appApi";
import { day, trucksApi } from "./fleetApi";
import { orders } from "./ordersApi";

export const POD = uuid(951);
export const TRUCK_PAPER = uuid(953);

const file = (n: number, fileName: string, type: string, values: Record<string, unknown>) => ({
  id: uuid(950 + n), fileName, originalFileName: fileName, type, ownerType: "load", status: "active",
  contentType: fileName.endsWith(".pdf") ? "application/pdf" : "image/jpeg", fileSizeBytes: 251_000,
  blobPath: `mau/${n}`, blobContainer: "mau", uploadedById: uuid(9), uploadedByName: "Lê Thị Lan",
  loadId: null, truckId: null, employeeId: null, description: null, notes: null, recipientName: null, capturedAt: null,
  captureLatitude: null, captureLongitude: null, expiryDate: null, expiryStatus: null, ...values,
});

export const documents = () => {
  const [first, second] = orders();
  return [
    file(1, "POD-giao-hang.jpg", "proof_of_delivery", {
      loadId: first?.id, fileSizeBytes: 1_890_000, uploadedByName: "Nguyễn Văn An", recipientName: "Vũ Thị Hạnh", capturedAt: at(-5),
      captureLatitude: 10.0012, captureLongitude: 105.7851, description: "Biên bản giao hàng có chữ ký người nhận", originalFileName: "IMG_2231.jpg",
    }),
    file(2, "Giay-van-tai.pdf", "BILL_OF_LADING", { loadId: second?.id, capturedAt: at(-9) }),
    file(3, "Dang-kiem-51C-290.45.jpg", "inspection", {
      ownerType: "truck", truckId: uuid(6), fileSizeBytes: 1_250_000, uploadedByName: "Phạm Văn Dũng", description: "Đăng kiểm",
      expiryDate: day(-4), expiryStatus: "EXPIRED",
    }),
    file(4, "Bang-lai-Nguyen-Van-An.pdf", "driver_license", {
      ownerType: "employee", employeeId: uuid(53), expiryDate: day(20), expiryStatus: "EXPIRING_SOON",
    }),
    file(5, "Bien-lai-cau-duong.pdf", "receipt", { loadId: first?.id, status: "archived", uploadedByName: null }),
  ];
};

export const documentsApi = (rows = documents()): AppApi => ({
  ...trucksApi(),
  "GET /api/documents": ({ query: { loadId, status, truckId, type } }) =>
    paged(rows.filter((item) =>
      (!type || item.type === type) && (!status || item.status === status)
      && (!loadId || item.loadId === loadId) && (!truckId || item.truckId === truckId))),
  "GET /api/documents/:id": ({ params }) => rows.find(({ id }) => id === params.id) ?? failure(404, "NOT_FOUND"),
  "DELETE /api/documents/:id": null,
});

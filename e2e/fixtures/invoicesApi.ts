/** Dữ liệu mẫu của các màn Hóa đơn và Thanh toán. */
import { at, failure, paged, uuid, type AppApi } from "./appApi";
import { customersApi, MINH_PHAT } from "./customersApi";
import { day } from "./fleetApi";

const invoice = (n: number, values: Record<string, unknown>) => ({
  id: uuid(7000 + n), number: n, type: "CUSTOMER", taxBehavior: "EXCLUSIVE", notes: null, loadId: null, customerId: uuid(9100 + n), customerName: "",
  subtotalCurrency: "VND", taxTotalCurrency: "VND", totalCurrency: "VND", sentAt: null, sentToEmail: null, dueDate: null, invoicePurpose: null,
  economicSign: 1, ratingSnapshotId: null, parentInvoiceId: null, billingChainId: null, ...values,
});
const amounts = (subtotalAmount: number) => ({ subtotalAmount, taxTotalAmount: subtotalAmount * 0.08, totalAmount: subtotalAmount * 1.08 });

export const invoices = () => [
  invoice(91, { status: "DRAFT", customerId: MINH_PHAT, customerName: "Minh Phát", ...amounts(21_300_000) }),
  invoice(88, { status: "SENT", customerName: "Thực phẩm An Khang", sentAt: at(-24 * 24), sentToEmail: "ketoan@ankhang.example", dueDate: day(6), ...amounts(17_000_000) }),
  invoice(85, {
    status: "PARTIALLY_PAID", invoicePurpose: "PRIMARY", ratingSnapshotId: uuid(1), billingChainId: uuid(2), loadId: uuid(1019), customerName: "Nội thất Gia Hưng",
    sentAt: at(-24 * 24 - 1), sentToEmail: "ketoan@giahung.example", dueDate: day(-9), ...amounts(12_000_000),
  }),
  invoice(84, { status: "PAID", type: "FREIGHT", customerName: "Dược Hòa Bình", sentAt: at(-24 * 24 - 2), sentToEmail: "hoadon@hoabinh.example", dueDate: day(-14), ...amounts(7_500_000) }),
];

const payment = (n: number, values: Record<string, unknown>) => ({
  id: uuid(8000 + n), status: "COMPLETED", amountCurrency: "VND", description: null, billingAddressLine1: "QL13", billingAddressCity: "Bến Cát",
  billingAddressState: "Bình Dương", billingAddressZipCode: "75000", billingAddressCountry: "Việt Nam", ...values,
});

export const payments = () => [
  payment(157, { status: "PENDING", invoiceId: uuid(7085), invoiceNumber: 85, amountAmount: 2_000_000, referenceNumber: null, description: "Thu tiền mặt tại kho", recordedAt: at(-5) }),
  payment(156, { invoiceId: uuid(7085), invoiceNumber: 85, amountAmount: 5_000_000, referenceNumber: "FT26344881207", recordedAt: at(-14 * 24) }),
  payment(155, { invoiceId: uuid(7084), invoiceNumber: 84, amountAmount: 8_100_000, referenceNumber: "FT26342115630", recordedAt: at(-16 * 24) }),
];

const lines = () => [
  { id: uuid(1), invoiceId: uuid(7085), description: "Cước Dĩ An, Vũng Tàu", type: "LINEHAUL", quantity: 1, order: 1, taxRatePercent: 8, taxAmount: 880_000, amountAmount: 11_000_000, amountCurrency: "VND" },
  { id: uuid(2), invoiceId: uuid(7085), description: "Phí chờ bốc hàng", type: "ACCESSORIAL", quantity: 2, order: 2, taxRatePercent: 8, taxAmount: 80_000, amountAmount: 1_000_000, amountCurrency: "VND" },
];

const metric = (value: number) => ({ availability: "AVAILABLE", unit: "VND", value });
const bucket = (id: string, value: number, invoiceCount: number) => ({ id, amount: metric(value), shareOfOutstanding: metric(0), invoiceCount });

/** `extra` ghi đè từng đường dẫn, ví dụ để giả lập lỗi. */
export const invoicesApi = (extra: AppApi = {}): AppApi => ({
  ...customersApi(),
  "GET /api/invoices": ({ query: { customerId, status, type } }) =>
    paged(invoices().filter((item) => (!status || item.status === status) && (!type || item.type === type) && (!customerId || item.customerId === customerId))),
  "GET /api/invoices/:id": ({ params }) => invoices().find(({ id }) => id === params.id) ?? failure(404, "NOT_FOUND"),
  "GET /api/invoices/:id/lines": ({ params }) => lines().filter(({ invoiceId }) => invoiceId === params.id),
  // Đơn 1019 chưa có POD.
  "GET /api/documents": ({ query: { loadId, type } }) =>
    paged(loadId && loadId !== uuid(1019) ? [{ id: uuid(6000), loadId, type: type ?? "proof_of_delivery", status: "ACTIVE", fileName: "bien-ban-giao-hang.jpg" }] : []),
  "POST /api/invoices": ({ body }) => ({ ...invoice(92, {}), ...(body as object) }),
  "PUT /api/invoices/:id": ({ body, params }) => ({ ...(body as object), id: params.id }),
  "GET /api/payments": ({ query: { invoiceId, status } }) =>
    paged(payments().filter((item) => (!invoiceId || item.invoiceId === invoiceId) && (!status || item.status === status))),
  "GET /api/payments/:id": ({ params }) => payments().find(({ id }) => id === params.id) ?? failure(404, "NOT_FOUND"),
  "POST /api/payments": ({ body }) => ({ ...payment(158, { status: "PENDING", invoiceNumber: 85, recordedAt: at(0) }), ...(body as object) }),
  "PUT /api/payments/:id": ({ body, params }) => ({ ...payments().find(({ id }) => id === params.id), ...(body as object) }),
  "POST /api/payments/:id/cancel": ({ params }) => ({ ...payments().find(({ id }) => id === params.id), status: "CANCELLED" }),
  "GET /api/reports/receivables/aging": ({ query: { asOf } }) => ({
    currency: "VND", asOf, outstandingTotal: metric(26_320_000), overdueTotal: metric(7_960_000), invoiceCount: 2, invoicesWithoutDueDate: 0,
    buckets: [
      bucket("current", 18_360_000, 1), bucket("days1To30", 7_960_000, 1), bucket("days31To60", 0, 0), bucket("days61To90", 0, 0), bucket("over90", 0, 0), bucket("noDueDate", 0, 0),
    ],
  }),
  ...extra,
});

/** Dữ liệu mẫu của màn Khách hàng: khách, đơn trong tháng, hóa đơn và công nợ. */
import { at, failure, paged, type AppApi } from "./appApi";
import { day } from "./fleetApi";
import { orders, ordersApi } from "./ordersApi";

const id = (n: number) => `00000000-0000-4000-8000-00000000${n}`;
export const MINH_PHAT = id(9001);

const base = {
  isVatExempt: false, defaultCurrency: "VND", addressCountry: "Việt Nam", addressLine2: null, addressZipCode: null, createdAt: at(-5000),
  status: "ACTIVE", notes: null, contactName: null, contactPhone: null,
};

export const customers = () => [
  { ...base, id: MINH_PHAT, name: "Minh Phát", code: "MINHPHAT", taxId: "0301234567", email: "ketoan@minhphat.example", phone: "0274 555 0112", contactName: "Lê Thu Hà", contactPhone: "0909 123 456", paymentTermsDays: 30, notes: "Gọi kho trước 30 phút", addressLine1: "KCN Sóng Thần 1", addressCity: "Dĩ An", addressState: "Bình Dương" },
  { ...base, id: id(9002), name: "Điện máy Tân Long", code: "TANLONG", taxId: "0309876543", email: "dathang@tanlong.example", phone: "028 5550 2210", contactName: "Phạm Minh Đức", contactPhone: "0912 555 018", paymentTermsDays: 15, addressLine1: "12 Đồng Văn Cống", addressCity: "Thủ Đức", addressState: "TP.HCM" },
  { ...base, id: id(9003), name: "Nội thất Gia Hưng", code: "GIAHUNG", taxId: null, email: null, phone: "0274 555 0190", paymentTermsDays: 0, addressLine1: "QL13", addressCity: "Bến Cát", addressState: "Bình Dương" },
  { ...base, id: id(9004), name: "Nhựa Đại Thành", code: null, taxId: "3700555123", email: "vanphong@daithanh.example", phone: null, paymentTermsDays: null, status: "INACTIVE", addressLine1: null, addressCity: "Củ Chi", addressState: "TP.HCM" },
];

const load = (n: number, values: Record<string, unknown>) => ({ ...orders()[0], id: id(n), number: n, ...values });
const VUNG_TAU = { destinationAddressLine1: "Kho Vũng Tàu", destinationAddressCity: "Vũng Tàu", destinationAddressState: "Bà Rịa - Vũng Tàu" };

export const customerLoads = () => [
  load(1024, { requestedDeliveryDate: at(20), requestedPickupDate: at(15) }),
  load(1023, { status: "IN_TRANSIT", deliveryCostAmount: 3_900_000, originAddressLine1: "Cảng Cát Lái", originAddressCity: "Thủ Đức", originAddressState: "TP.HCM", ...VUNG_TAU, pickedUpAt: at(-3), requestedDeliveryDate: at(3) }),
  load(1019, { status: "DELIVERED", assignedTruckNumber: "60C-305.77", deliveryCostAmount: 4_200_000, ...VUNG_TAU, pickedUpAt: at(-30), requestedDeliveryDate: at(-24), deliveredAt: at(-25) }),
  load(1012, { status: "COMPLETED", assignedTruckNumber: "51D-117.03", deliveryCostAmount: 3_500_000, destinationAddressLine1: "Kho Mỹ Tho", destinationAddressCity: "Mỹ Tho", destinationAddressState: "Tiền Giang", requestedDeliveryDate: at(-120), deliveredAt: at(-118) }),
  load(1007, { status: "COMPLETED", assignedTruckNumber: "51C-482.16", requestedDeliveryDate: at(-190), deliveredAt: at(-192) }),
];

const invoice = (n: number, values: Record<string, unknown>) => ({
  id: id(7000 + n), number: n, type: "CUSTOMER", status: "PAID", customerId: MINH_PHAT, customerName: "Minh Phát", totalCurrency: "VND", subtotalCurrency: "VND",
  taxTotalCurrency: "VND", invoicePurpose: "PRIMARY", economicSign: 1, ...values,
});

export const customerInvoices = () => [
  invoice(91, { status: "DRAFT", totalAmount: 7_344_000, loadId: id(1019), dueDate: null, sentAt: null }),
  invoice(83, { status: "SENT", totalAmount: 3_780_000, loadId: id(1012), dueDate: day(-3), sentAt: at(-110) }),
  invoice(71, { totalAmount: 7_344_000, loadId: id(1007), dueDate: day(-10), sentAt: at(-180) }),
];

/** `extra` ghi đè từng đường dẫn, ví dụ để giả lập lỗi. */
export const customersApi = (extra: AppApi = {}): AppApi => ({
  ...ordersApi(customerLoads()),
  "GET /api/customers": ({ query: { search, status } }) =>
    paged(customers().filter((customer) =>
      (!status || customer.status === status) && (!search || customer.name.toLowerCase().includes(search.toLowerCase())))),
  "GET /api/customers/:id": ({ params }) => customers().find((customer) => customer.id === params.id) ?? failure(404, "NOT_FOUND"),
  "GET /api/customers/:id/balance": ({ params, query }) => ({
    customerId: params.id, totalInvoiced: 11_124_000, totalPaid: 7_344_000, openBalance: params.id === MINH_PHAT ? 3_780_000 : 0, currency: query.currency, invoiceCount: 2,
  }),
  "POST /api/customers": ({ body }) => ({ ...body, id: MINH_PHAT }),
  "PUT /api/customers/:id": ({ body, params }) => ({ ...body, id: params.id }),
  "GET /api/invoices": ({ query: { customerId } }) => paged(customerInvoices().filter((item) => !customerId || item.customerId === customerId)),
  ...extra,
});

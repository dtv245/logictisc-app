/**
 * PHIẾU XÁC NHẬN VẬN CHUYỂN — khổ A4, in hoặc "Lưu thành PDF" qua hộp thoại in của trình duyệt.
 * Dữ liệu thật từ Load + Customer; KHÔNG phải hóa đơn điện tử.
 */
import type { Load } from "@/types/loads/load.types";
import type { CustomerView } from "@/types/handoff.generated";
import { formatMoney } from "@/utils/formatters/money";
import { cubicFeetToCubicMeters, lbsToKg, milesToKm } from "@/utils/loads/loadUnits";
import { LOAD_SERVICE_TYPES } from "@/utils/loads/loadPricing";
import dayjs from "dayjs";

export interface ShippingConfirmationDocumentProps {
  load: Load;
  customer: CustomerView | undefined;
  carrierName: string;
  printedAt: Date;
}

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value : "—");
const join = (...parts: unknown[]) =>
  parts.filter((part) => typeof part === "string" && part.trim()).join(", ") || "—";
const when = (value: unknown) =>
  typeof value === "string" && dayjs(value).isValid() ? dayjs(value).format("DD/MM/YYYY HH:mm") : "—";
const positive = (value: unknown) => (typeof value === "number" && value > 0 ? value : undefined);

export function ShippingConfirmationDocument({ load, customer, carrierName, printedAt }: ShippingConfirmationDocumentProps) {
  const record = load as Load & Record<string, unknown>;
  const weightLbs = positive(record.weightLbs);
  const volumeCuft = positive(record.volumeCuft);
  const distance = positive(record.distance);
  const weightKg = weightLbs !== undefined ? lbsToKg(weightLbs) : undefined;
  const volumeM3 = volumeCuft !== undefined ? cubicFeetToCubicMeters(volumeCuft) : undefined;
  const currency = text(record.deliveryCostCurrency) === "—" ? "VND" : String(record.deliveryCostCurrency);
  const amount = typeof record.deliveryCostAmount === "number" ? record.deliveryCostAmount : undefined;
  const money = (value: number) => formatMoney(value, { locale: "vi-VN", currency });
  const service = LOAD_SERVICE_TYPES.find((item) => item.code === record.type)?.label ?? text(record.type);

  return (
    <article className="shipping-confirmation" data-testid="shipping-confirmation">
      <header className="shipping-confirmation__header">
        <div className="shipping-confirmation__carrier">
          <img src="/favicon.svg" alt="" width={40} height={40} />
          <div>
            <strong>{carrierName}</strong>
            <div className="shipping-confirmation__muted">Đơn vị vận tải</div>
          </div>
        </div>
        <div className="shipping-confirmation__meta">
          <div>Mã phiếu: <strong>PXN-{record.number ?? "—"}</strong></div>
          <div>Mã Load: <strong>#{record.number ?? "—"}</strong></div>
          <div>Ngày lập phiếu: {dayjs(printedAt).format("DD/MM/YYYY HH:mm")}</div>
        </div>
      </header>

      <h1 className="shipping-confirmation__title">PHIẾU XÁC NHẬN VẬN CHUYỂN</h1>
      <p className="shipping-confirmation__disclaimer">Đây không phải hóa đơn điện tử.</p>

      <section className="shipping-confirmation__grid">
        <div>
          <h2>Khách hàng</h2>
          <p><strong>{text(customer?.name ?? record.customerName)}</strong></p>
          <p>MST: {text(customer?.taxId)}</p>
          <p>Địa chỉ: {join(customer?.addressLine1, customer?.addressCity, customer?.addressState, customer?.addressCountry)}</p>
          <p>Liên hệ: {join(customer?.phone, customer?.email)}</p>
        </div>
        <div>
          <h2>Dịch vụ</h2>
          <p>Tên lô hàng: {text(record.name)}</p>
          <p>Loại dịch vụ: {service}</p>
          <p>Cự ly: {distance !== undefined ? `${milesToKm(distance).toLocaleString("vi-VN")} km` : "—"}</p>
        </div>
        <div>
          <h2>Điểm lấy hàng (người gửi)</h2>
          <p>{join(record.originAddressLine1, record.originAddressLine2, record.originAddressCity, record.originAddressState, record.originAddressCountry)}</p>
          <p>Thời gian lấy: {when(record.requestedPickupDate)}</p>
        </div>
        <div>
          <h2>Điểm giao hàng (người nhận)</h2>
          <p>{join(record.destinationAddressLine1, record.destinationAddressLine2, record.destinationAddressCity, record.destinationAddressState, record.destinationAddressCountry)}</p>
          <p>Thời gian giao: {when(record.requestedDeliveryDate)}</p>
        </div>
      </section>

      <h2>Hàng hóa</h2>
      <table className="shipping-confirmation__table">
        <thead>
          <tr><th>Mô tả</th><th>Trọng lượng</th><th>Thể tích</th><th>Ghi chú</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>{text(record.name)}</td>
            <td>{weightKg !== undefined ? `${weightKg.toLocaleString("vi-VN")} kg` : "—"}</td>
            <td>{volumeM3 !== undefined ? `${volumeM3.toLocaleString("vi-VN")} m³` : "—"}</td>
            <td>{record.isHazmat ? `Hàng nguy hiểm ${text(record.hazmatClass)} · ${text(record.unNumber)}` : "—"}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th>Tổng</th>
            <th>{weightKg !== undefined ? `${weightKg.toLocaleString("vi-VN")} kg` : "—"}</th>
            <th>{volumeM3 !== undefined ? `${volumeM3.toLocaleString("vi-VN")} m³` : "—"}</th>
            <th />
          </tr>
        </tfoot>
      </table>

      <h2>Cước vận chuyển</h2>
      <table className="shipping-confirmation__table">
        <tbody>
          <tr><td>Cước vận chuyển</td><td className="num">{amount !== undefined ? money(amount) : "—"}</td></tr>
          <tr><td>Thuế</td><td className="num">Theo hóa đơn tài chính</td></tr>
          <tr><th>Tổng tiền (chưa gồm thuế)</th><th className="num">{amount !== undefined ? money(amount) : "—"}</th></tr>
        </tbody>
      </table>

      <h2>Ghi chú</h2>
      <p className="shipping-confirmation__notes">{text(record.notes)}</p>

      <h2>Điều khoản vận chuyển</h2>
      <p className="shipping-confirmation__notes">
        Theo hợp đồng / thỏa thuận vận chuyển đã ký giữa hai bên. Phiếu này xác nhận thông tin lô hàng, không thay thế hóa đơn.
      </p>

      <footer className="shipping-confirmation__signatures">
        <div><strong>Bên gửi</strong><span>(Ký, ghi rõ họ tên)</span></div>
        <div><strong>Đơn vị vận tải</strong><span>(Ký, ghi rõ họ tên)</span></div>
        <div><strong>Bên nhận</strong><span>(Ký, ghi rõ họ tên)</span></div>
      </footer>
    </article>
  );
}

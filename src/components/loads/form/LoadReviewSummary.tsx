/** Bản xem trước toàn bộ Load ở bước xác nhận, đọc trực tiếp từ form — không gọi API ghi. */
import { useOne } from "@refinedev/core";
import { Descriptions, Form, Tag, type FormInstance } from "antd";
import dayjs from "dayjs";

import type { CustomerView } from "@/types/handoff.generated";
import { formatMoney } from "@/utils/formatters/money";
import { LOAD_SERVICE_TYPES } from "@/utils/loads/loadPricing";

const place = (line1?: string, city?: string, state?: string, country?: string) =>
  [line1, city, state, country].filter((part) => typeof part === "string" && part.trim()).join(", ") || "—";

const when = (value: unknown) => (value && dayjs(value as string).isValid() ? dayjs(value as string).format("DD/MM/YYYY HH:mm") : "—");

export function LoadReviewSummary({ form, manualOverride }: { form: FormInstance; manualOverride: boolean }) {
  const v = (name: string) => form.getFieldValue(name) as string | undefined;
  // useWatch để bản xem trước cập nhật ngay khi quay lại sửa bước trước.
  const values = Form.useWatch([], { form, preserve: true }) as Record<string, unknown> | undefined;
  const customerId = values?.customerId as string | undefined;
  const { data } = useOne<CustomerView>({ resource: "customers", id: customerId ?? "", queryOptions: { enabled: Boolean(customerId) } });
  const service = LOAD_SERVICE_TYPES.find((item) => item.code === values?.type);
  const cost = Number(values?.deliveryCostAmount);

  return (
    <Descriptions data-testid="load-review-summary" bordered size="small" column={1} title="Xem lại trước khi tạo">
      <Descriptions.Item label="Tên đơn hàng">{v("name") || "—"}</Descriptions.Item>
      <Descriptions.Item label="Khách hàng">{data?.data?.name ?? "—"}</Descriptions.Item>
      <Descriptions.Item label="Lấy hàng">
        {place(v("originAddressLine1"), v("originAddressCity"), v("originAddressState"), v("originAddressCountry"))}
        <br />
        {when(values?.requestedPickupDate)}
      </Descriptions.Item>
      <Descriptions.Item label="Giao hàng">
        {place(v("destinationAddressLine1"), v("destinationAddressCity"), v("destinationAddressState"), v("destinationAddressCountry"))}
        <br />
        {when(values?.requestedDeliveryDate)}
      </Descriptions.Item>
      <Descriptions.Item label="Hàng hóa">
        {Number(values?.weightKg) > 0 ? `${Number(values?.weightKg).toLocaleString("vi-VN")} kg` : "— kg"} ·{" "}
        {Number(values?.volumeM3) > 0 ? `${Number(values?.volumeM3).toLocaleString("vi-VN")} m³` : "— m³"}
        {values?.isHazmat ? <Tag color="red" style={{ marginInlineStart: 8 }}>Hàng nguy hiểm {String(values?.unNumber ?? "")}</Tag> : null}
      </Descriptions.Item>
      <Descriptions.Item label="Loại dịch vụ">{service?.label ?? "—"}</Descriptions.Item>
      <Descriptions.Item label="Cự ly">{Number(values?.distanceKm) > 0 ? `${Number(values?.distanceKm).toLocaleString("vi-VN")} km` : "—"}</Descriptions.Item>
      <Descriptions.Item label="Cước phí">
        {Number.isFinite(cost) ? formatMoney(cost, { locale: "vi-VN", currency: "VND" }) : "—"}{" "}
        {manualOverride ? <Tag color="orange">Nhập tay: {String(values?.priceOverrideReason ?? "")}</Tag> : <Tag color="blue">Theo báo giá</Tag>}
      </Descriptions.Item>
    </Descriptions>
  );
}

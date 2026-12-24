import { Form, Tooltip, type FormInstance } from "antd";
import dayjs from "dayjs";
import { useMemo } from "react";

import { formatMoney } from "@/utils/formatters/money";
import { useRouteEstimate } from "@/hooks/useRouteEstimate";
import { formatEstimatedDistance, METERS_PER_MILE } from "@/utils/loads/loadPricing";
import { LOAD_PRICING_CURRENCY } from "@/components/loads/form/loadFormConfig";
import { estimateDeliveryAt } from "@/utils/loads/loadSchedule";
import { isUsableCoordinate } from "@/utils/routeEstimate";
import "@/components/loads/form/load-summary.scss";
import { formatDurationMinutes } from "@/utils/duration";

export interface LoadSummaryPanelProps {
  form: FormInstance;
}

const toCoordinate = (latitude: unknown, longitude: unknown) => {
  const candidate = { latitude: Number(latitude), longitude: Number(longitude) };
  return isUsableCoordinate(candidate) ? candidate : null;
};

const placeLabel = (city?: string, state?: string, line1?: string) =>
  [city, state].filter(Boolean).join(", ") || line1 || "Chưa nhập";

const formatCost = (value: unknown, currency: string): string => {
  const amount = Number(value);
  return Number.isFinite(amount) ? formatMoney(amount, { locale: "vi-VN", currency }) : "—";
};

/**
 * Panel tóm tắt tuyến bên phải form tạo Load.
 *
 * - Khoảng cách/thời gian lấy từ OSRM theo toạ độ thật của hai đầu (cache 10 phút).
 * - Chỉ đọc: cự ly (`distanceKm`) và cước do khối "Cước vận chuyển" điền theo báo giá máy chủ.
 * - Không bịa giá vốn: API tạo Load chưa có dữ liệu giá vốn.
 */
export function LoadSummaryPanel({ form }: LoadSummaryPanelProps) {
  const originLatitude = Form.useWatch("originLocationLatitude", form);
  const originLongitude = Form.useWatch("originLocationLongitude", form);
  const destinationLatitude = Form.useWatch("destinationLocationLatitude", form);
  const destinationLongitude = Form.useWatch("destinationLocationLongitude", form);
  const originCity = Form.useWatch("originAddressCity", form) as string | undefined;
  const originState = Form.useWatch("originAddressState", form) as string | undefined;
  const originLine1 = Form.useWatch("originAddressLine1", form) as string | undefined;
  const destinationCity = Form.useWatch("destinationAddressCity", form) as string | undefined;
  const destinationState = Form.useWatch("destinationAddressState", form) as string | undefined;
  const destinationLine1 = Form.useWatch("destinationAddressLine1", form) as string | undefined;
  const distanceKm = Form.useWatch("distanceKm", form);
  const weightKg = Form.useWatch("weightKg", form);
  const cost = Form.useWatch("deliveryCostAmount", form);
  const currency = Form.useWatch("deliveryCostCurrency", form) as string | undefined;
  const pickupDate = Form.useWatch("requestedPickupDate", form);

  const origin = useMemo(
    () => toCoordinate(originLatitude, originLongitude),
    [originLatitude, originLongitude],
  );
  const destination = useMemo(
    () => toCoordinate(destinationLatitude, destinationLongitude),
    [destinationLatitude, destinationLongitude],
  );
  const { estimate, isLoading, isError } = useRouteEstimate(origin, destination);


  const suggestedEta = estimate
    ? estimateDeliveryAt(pickupDate as Date | string | number | null | undefined, estimate.durationMinutes)
    : null;
  const shownDistanceMeters =
    Number(distanceKm) > 0
      ? Math.round(Number(distanceKm) * 1000)
      : estimate
        ? Math.round(estimate.distanceMiles * METERS_PER_MILE)
        : null;

  const rows: Array<{ label: string; value: string }> = [
    {
      label: "Tuyến",
      value: `${placeLabel(originCity, originState, originLine1)} → ${placeLabel(
        destinationCity,
        destinationState,
        destinationLine1,
      )}`,
    },
    {
      label: "Khoảng cách",
      value: shownDistanceMeters
        ? `${formatEstimatedDistance(shownDistanceMeters)}${estimate ? " (OSRM)" : ""}`
        : "—",
    },
    {
      label: "Thời gian chạy",
      value: formatDurationMinutes(estimate?.durationMinutes),
    },
    {
      label: "ETA dự kiến",
      value: suggestedEta ? dayjs(suggestedEta).format("DD/MM/YYYY HH:mm") : "—",
    },
    {
      label: "Cước phí",
      value: formatCost(cost, currency || LOAD_PRICING_CURRENCY),
    },
    {
      label: "Trọng lượng",
      value: Number(weightKg) > 0 ? `${Number(weightKg).toLocaleString("vi-VN")} kg` : "—",
    },
  ];

  return (
    <section className="load-summary" aria-label="Tóm tắt đơn hàng">
      <div className="load-summary__title">Tóm tắt đơn hàng</div>

      {isLoading && <div aria-live="polite" className="load-summary__hint">Đang tính tuyến…</div>}
      {isError && (
        <div className="load-summary__hint load-summary__hint--error" role="status">
          Không tính được tuyến. Kiểm tra tọa độ GPS hoặc kết nối dịch vụ tuyến đường.
        </div>
      )}
      {!isLoading && !isError && !estimate ? (
        <div className="load-summary__hint">Nhập tọa độ lấy hàng và giao hàng để xem ước tính tuyến.</div>
      ) : null}

      {rows.map((row) => (
        <div className="load-summary__row" key={row.label}>
          <span>{row.label}</span>
          <Tooltip title={row.value}>
            <strong className="table-cell-ellipsis">{row.value}</strong>
          </Tooltip>
        </div>
      ))}

      {suggestedEta && (
        <button
          className="load-summary__use-eta"
          onClick={() =>
            form.setFields([{ name: "requestedDeliveryDate", value: dayjs(suggestedEta) }])
          }
          type="button"
        >
          Dùng giờ giao dự kiến
        </button>
      )}

      <div className="load-summary__notice">
        <strong>Biên lợi nhuận</strong>
        <span>Chưa có dữ liệu giá vốn từ hệ thống.</span>
      </div>
    </section>
  );
}

/**
 * Khối "Cước vận chuyển" của form Load.
 *
 * - Giá do backend tính (POST /api/rating/quote) theo bảng giá của tenant; frontend không
 *   giữ đơn giá hay công thức. Khi đầu vào đổi, giá cũ bị xóa khỏi ô cước ngay để không
 *   lưu nhầm giá hết hiệu lực.
 * - Quãng đường hiển thị km; backend vẫn lưu dặm (`distance`) — đổi ở adapter loadUnits.
 * - Sửa giá tay chỉ dành cho người có quyền `rates:RATE_OVERRIDE` và bắt buộc nhập lý do.
 */
import { useCan } from "@refinedev/core";
import { Button, Col, Flex, Form, Input, InputNumber, Row, Select, Space, Tag, Typography, type FormInstance } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useEffect, useMemo } from "react";

import { LoadQuoteBreakdown } from "@/components/loads/form/LoadQuoteBreakdown";
import { LOAD_PRICING_CURRENCY } from "@/components/loads/form/loadFormConfig";
import { useLoadQuote } from "@/hooks/loads/useLoadQuote";
import { useRouteEstimate } from "@/hooks/useRouteEstimate";
import { formatDurationMinutes } from "@/utils/duration";
import {
  estimateRoadDistanceFallback,
  formatEstimatedDistance,
  LOAD_SERVICE_TYPES,
  METERS_PER_MILE,
} from "@/utils/loads/loadPricing";
import { coordinateFieldNames } from "@/utils/forms/coordinateFields";
import { coordinatesDiffer, isUsableCoordinate } from "@/utils/routeEstimate";

export interface LoadRoutePricingPanelProps {
  form: FormInstance;
  isEdit?: boolean;
  manualOverride?: boolean;
  onToggleManualOverride?: (nextManual: boolean) => void;
}

const toCoordinate = (latitude: unknown, longitude: unknown) => {
  const candidate = { latitude: Number(latitude), longitude: Number(longitude) };
  return isUsableCoordinate(candidate) ? candidate : null;
};

const toBusinessDate = (value: unknown): string | null => {
  if (!value) return null;
  const parsed = dayjs.isDayjs(value) ? (value as Dayjs) : dayjs(value as string);
  return parsed.isValid() ? parsed.format("YYYY-MM-DD") : null;
};

const ROUTE_INPUT_FIELDS = (["origin", "destination"] as const).flatMap((stop) => [
  `${stop}TerminalId`,
  ...["Line1", "City", "State", "ZipCode", "Country"].map((part) => `${stop}Address${part}`),
  ...coordinateFieldNames(`${stop}Location`),
]);

const roundKm = (meters: number) => Math.round((meters / 1000) * 10) / 10;

export function LoadRoutePricingPanel({
  form,
  isEdit = false,
  manualOverride = false,
  onToggleManualOverride,
}: LoadRoutePricingPanelProps) {
  const watchOptions = { form, preserve: true };
  const originLat = Form.useWatch("originLocationLatitude", watchOptions);
  const originLng = Form.useWatch("originLocationLongitude", watchOptions);
  const destLat = Form.useWatch("destinationLocationLatitude", watchOptions);
  const destLng = Form.useWatch("destinationLocationLongitude", watchOptions);
  const customerId = Form.useWatch("customerId", watchOptions);
  const pickupDate = toBusinessDate(Form.useWatch("requestedPickupDate", watchOptions));
  const serviceType = Form.useWatch("type", watchOptions) as string | undefined;
  const overrideAccess = useCan({ resource: "rates", action: "RATE_OVERRIDE" });
  const canOverride = Boolean(overrideAccess.data?.can);

  const origin = useMemo(() => toCoordinate(originLat, originLng), [originLat, originLng]);
  const destination = useMemo(() => toCoordinate(destLat, destLng), [destLat, destLng]);
  const hasRoute = coordinatesDiffer(origin, destination);

  const quoteState = useLoadQuote({
    customerId,
    pickupDate,
    currency: LOAD_PRICING_CURRENCY,
    service: serviceType,
    origin,
    destination,
  });
  const { estimate: clientRoute, isLoading: routeLoading } = useRouteEstimate(origin, destination);

  // Ưu tiên quãng đường máy chủ dùng để tính giá; nếu chưa có thì dùng tuyến OSRM/ước lượng phía trình duyệt.
  const route = useMemo(() => {
    const serverRoute = quoteState.quote?.route;
    if (serverRoute) {
      return {
        meters: Number(serverRoute.distanceMeters),
        minutes: Math.round(serverRoute.durationSeconds / 60),
        source: "Máy chủ (dùng để tính giá)",
      };
    }
    if (!hasRoute) return null;
    if (clientRoute) {
      return {
        meters: Math.round(clientRoute.distanceMiles * METERS_PER_MILE),
        minutes: clientRoute.durationMinutes,
        source: "Tuyến đường bộ OSRM",
      };
    }
    const fallback = estimateRoadDistanceFallback(origin, destination);
    return fallback ? { meters: fallback.distanceMeters, minutes: fallback.durationMinutes, source: "Ước lượng đường chim bay × 1,25" } : null;
  }, [clientRoute, destination, hasRoute, origin, quoteState.quote?.route]);

  useEffect(() => {
    if (manualOverride || !route) return;
    // Khi sửa, giữ quãng đường đã lưu cho tới khi người dùng đổi điểm lấy hoặc điểm giao.
    if (isEdit && form.getFieldValue("distanceKm") && !form.isFieldsTouched([...ROUTE_INPUT_FIELDS])) return;
    form.setFieldValue("distanceKm", roundKm(route.meters));
  }, [form, isEdit, manualOverride, route]);

  const { status, quote } = quoteState;
  useEffect(() => {
    if (manualOverride) return;
    if (status === "ready" && quote) {
      form.setFieldValue("deliveryCostAmount", Number(quote.subtotal));
      form.setFieldValue("pricingQuote", quote);
      return;
    }
    // Bản ghi đang sửa giữ giá đã lưu cho tới khi có báo giá mới hợp lệ.
    if (isEdit && status === "incomplete") return;
    form.setFieldValue("deliveryCostAmount", undefined);
    form.setFieldValue("pricingQuote", undefined);
  }, [form, isEdit, manualOverride, quote, status]);

  const lockedStyle = manualOverride ? undefined : { backgroundColor: "#f5f7fa" };

  return (
    <div data-testid="load-route-pricing-panel" className="load-pricing-panel">
      <Form.Item name="deliveryCostCurrency" hidden initialValue={LOAD_PRICING_CURRENCY}>
        <Input />
      </Form.Item>
      {/* Đăng ký field để onFinish trả về báo giá (antd chỉ trả các field có Form.Item);
          thiếu nó payload mất `pricing` và backend coi giá là chưa kiểm chứng. */}
      <Form.Item name="pricingQuote" hidden noStyle />
      <Row gutter={[16, 8]}>
        <Col xs={24} md={12}>
          <Form.Item label="Loại dịch vụ" name="type" rules={[{ required: true, message: "Vui lòng chọn loại dịch vụ" }]}>
            <Select
              placeholder="Chọn loại dịch vụ"
              options={LOAD_SERVICE_TYPES.map((item) => ({ value: item.code, label: `${item.label} — ${item.description}` }))}
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>Tuyến & quãng đường</Typography.Text>
          <div data-testid="load-route-distance" style={{ fontWeight: 600 }}>
            {route ? formatEstimatedDistance(route.meters) : routeLoading ? "Đang tính tuyến đường…" : "Chưa đủ 2 tọa độ"}
          </div>
          {route && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              ~{formatDurationMinutes(route.minutes)} · {route.source}
            </Typography.Text>
          )}
        </Col>
      </Row>

      <LoadQuoteBreakdown {...quoteState} onRetry={quoteState.retry} />

      <Row gutter={[16, 0]} style={{ marginTop: 16 }}>
        <Col xs={24} md={12}>
          <Form.Item
            label={
              <Flex align="center" gap={6}>
                <span>Cước phí vận chuyển (VND)</span>
                <Tag color={manualOverride ? "orange" : "blue"} style={{ marginInlineEnd: 0 }}>
                  {manualOverride ? "Nhập tay" : "Theo báo giá"}
                </Tag>
              </Flex>
            }
            name="deliveryCostAmount"
            rules={[{ required: true, message: "Chưa có giá cước hợp lệ. Chờ báo giá hoặc nhập tay (cần quyền)." }]}
          >
            <InputNumber<number>
              min={0}
              precision={0}
              style={{ width: "100%", ...lockedStyle }}
              readOnly={!manualOverride}
              formatter={(value) => `${value ?? ""}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
              parser={(value) => Number((value ?? "").replace(/\./g, ""))}
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item
            label="Cự ly vận chuyển (km)"
            name="distanceKm"
            rules={[
              { required: true, message: "Chưa có cự ly" },
              { type: "number", min: 0.1, message: "Cự ly phải lớn hơn 0" },
            ]}
          >
            <InputNumber min={0} precision={1} style={{ width: "100%", ...lockedStyle }} readOnly={!manualOverride} />
          </Form.Item>
        </Col>
        {manualOverride && (
          <Col span={24}>
            <Form.Item
              label="Lý do sửa giá"
              name="priceOverrideReason"
              rules={[{ required: true, whitespace: true, message: "Bắt buộc nhập lý do khi sửa giá tay" }]}
            >
              <Input.TextArea rows={2} maxLength={500} placeholder="Ví dụ: Giá thỏa thuận theo hợp đồng khung số …" />
            </Form.Item>
          </Col>
        )}
      </Row>

      {onToggleManualOverride && canOverride && (
        <Space>
          <Button
            size="small"
            onClick={() => {
              const next = !manualOverride;
              if (next) form.setFieldValue("pricingQuote", undefined);
              else form.setFieldValue("priceOverrideReason", undefined);
              onToggleManualOverride(next);
            }}
          >
            {manualOverride ? "Quay lại giá theo bảng giá" : "Sửa giá tay"}
          </Button>
        </Space>
      )}
    </div>
  );
}

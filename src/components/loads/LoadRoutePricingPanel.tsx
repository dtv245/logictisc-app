import { Alert, Button, Col, Flex, Form, Row, Select, Tag, Typography, type FormInstance } from "antd";
import { useEffect, useMemo, useRef } from "react";

import { useRouteEstimate } from "@/hooks/useRouteEstimate";
import {
  calculateLoadPriceEstimate,
  estimateRoadDistanceFallback,
  formatEstimatedDistance,
  formatPricingMoney,
  LOAD_PACKAGE_RATES,
  METERS_PER_MILE,
  metersToDistanceDetails,
  resolvePackageConfig,
  resolvePricingCurrency,
  type DistanceEstimateDetails,
  type LoadPackageType,
  type SupportedPricingCurrency,
} from "@/utils/loadPricing";
import { formatDurationMinutes } from "@/utils/loadSchedule";
import { coordinatesDiffer, isUsableCoordinate } from "@/utils/routeEstimate";

export interface LoadRoutePricingPanelProps {
  form: FormInstance;
  isEdit?: boolean;
  /** Chế độ cho phép nhập tay cự ly / cước phí; mặc định `false` (hệ thống luôn tự tính). */
  manualOverride?: boolean;
  onToggleManualOverride?: (nextManual: boolean) => void;
}

const toCoordinate = (latitude: unknown, longitude: unknown) => {
  const candidate = { latitude: Number(latitude), longitude: Number(longitude) };
  return isUsableCoordinate(candidate) ? candidate : null;
};

const formatPlace = (city?: unknown, state?: unknown, line1?: unknown): string => {
  const parts = [city, state]
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim());
  if (parts.length > 0) return parts.join(", ");
  if (typeof line1 === "string" && line1.trim().length > 0) return line1.trim();
  return "Chưa nhập";
};

const CURRENCY_OPTIONS: Array<{ label: string; value: SupportedPricingCurrency }> = [
  { label: "USD ($)", value: "USD" },
  { label: "VND (₫)", value: "VND" },
];

const PACKAGE_CODES: LoadPackageType[] = ["STANDARD", "EXPEDITED", "REEFER", "FLATBED"];

/**
 * Khối chọn Loại đơn hàng / Gói dịch vụ (hiển thị giá ngay trong Select và 4 thẻ so sánh)
 * kết hợp tự động tính đường đi (OSRM + Haversine tức thì) để điền sẵn `distance` và `deliveryCostAmount`.
 */
export function LoadRoutePricingPanel({
  form,
  isEdit = false,
  manualOverride = false,
  onToggleManualOverride,
}: LoadRoutePricingPanelProps) {
  const originLat = Form.useWatch("originLocationLatitude", { form, preserve: true });
  const originLng = Form.useWatch("originLocationLongitude", { form, preserve: true });
  const destLat = Form.useWatch("destinationLocationLatitude", { form, preserve: true });
  const destLng = Form.useWatch("destinationLocationLongitude", { form, preserve: true });
  const originCity = Form.useWatch("originAddressCity", { form, preserve: true });
  const originState = Form.useWatch("originAddressState", { form, preserve: true });
  const originLine1 = Form.useWatch("originAddressLine1", { form, preserve: true });
  const destCity = Form.useWatch("destinationAddressCity", { form, preserve: true });
  const destState = Form.useWatch("destinationAddressState", { form, preserve: true });
  const destLine1 = Form.useWatch("destinationAddressLine1", { form, preserve: true });
  const packageType = Form.useWatch("type", { form, preserve: true }) as string | undefined;
  const isHazmat = Boolean(Form.useWatch("isHazmat", { form, preserve: true }));
  const rawCurrency = Form.useWatch("deliveryCostCurrency", { form, preserve: true });
  const manualDistance = Form.useWatch("distance", { form, preserve: true });
  const currentCost = Form.useWatch("deliveryCostAmount", { form, preserve: true });

  const currency = resolvePricingCurrency(rawCurrency);
  const selectedPackage = resolvePackageConfig(packageType).code;

  const origin = useMemo(() => toCoordinate(originLat, originLng), [originLat, originLng]);
  const destination = useMemo(() => toCoordinate(destLat, destLng), [destLat, destLng]);
  const hasDistinctCoords = coordinatesDiffer(origin, destination);

  const { estimate: osrmEstimate, isLoading } = useRouteEstimate(origin, destination);

  // Tức thì hiển thị ước lượng Haversine × 1,25 ngay khi có 2 địa chỉ, rồi tự nâng cấp lên OSRM khi phản hồi về.
  const routeDistance: DistanceEstimateDetails | null = useMemo(() => {
    if (!hasDistinctCoords) return null;
    if (osrmEstimate) {
      return metersToDistanceDetails(
        Math.round(osrmEstimate.distanceMiles * METERS_PER_MILE),
        osrmEstimate.durationMinutes,
        "osrm",
      );
    }
    return estimateRoadDistanceFallback(origin, destination);
  }, [destination, hasDistinctCoords, origin, osrmEstimate]);

  const effectiveDistanceMeters = useMemo(() => {
    if (routeDistance) return routeDistance.distanceMeters;
    const numericDistance = Number(manualDistance);
    if (Number.isFinite(numericDistance) && numericDistance > 0) {
      return Math.round(numericDistance * METERS_PER_MILE);
    }
    return 0;
  }, [manualDistance, routeDistance]);

  const allPackageEstimates = useMemo(() => {
    if (effectiveDistanceMeters <= 0) return null;
    return PACKAGE_CODES.map((code) =>
      calculateLoadPriceEstimate({
        distanceMeters: effectiveDistanceMeters,
        packageType: code,
        isHazmat,
        currency,
      }),
    );
  }, [currency, effectiveDistanceMeters, isHazmat]);

  const priceEstimate = useMemo(
    () => allPackageEstimates?.find((item) => item.packageType === selectedPackage) ?? null,
    [allPackageEstimates, selectedPackage],
  );

  const lastAutoDistanceRef = useRef<number | null>(null);
  const lastAutoCostRef = useRef<number | null>(null);
  const prevRouteKeyRef = useRef<string>("");
  const prevPricingFilterKeyRef = useRef<string>(`${selectedPackage}|${currency}|${isHazmat}`);

  const routeKey = routeDistance
    ? `${origin?.latitude},${origin?.longitude}|${destination?.latitude},${destination?.longitude}|${routeDistance.source}|${routeDistance.distanceMeters}`
    : "";

  // Tự động điền cự ly vận chuyển theo kết quả tìm đường khi ở chế độ tự tính (mặc định).
  useEffect(() => {
    if (!routeDistance || manualOverride) return;
    const routeChanged = prevRouteKeyRef.current !== routeKey;
    prevRouteKeyRef.current = routeKey;

    const current = Number(form.getFieldValue("distance"));
    const hasSavedEditValue =
      isEdit && !routeChanged && lastAutoDistanceRef.current === null && Number.isFinite(current) && current > 0;
    if (hasSavedEditValue) return;

    lastAutoDistanceRef.current = routeDistance.distanceMiles;
    form.setFieldValue("distance", routeDistance.distanceMiles);
  }, [form, isEdit, manualOverride, routeDistance, routeKey]);

  // Tự động điền cước phí vận chuyển khi khoảng cách, gói dịch vụ, Hazmat hoặc tiền tệ thay đổi.
  useEffect(() => {
    const nextFilterKey = `${selectedPackage}|${currency}|${isHazmat}`;
    const filterChangedByUser = prevPricingFilterKeyRef.current !== nextFilterKey;
    prevPricingFilterKeyRef.current = nextFilterKey;

    if (!priceEstimate || manualOverride) return;
    const current = Number(form.getFieldValue("deliveryCostAmount"));
    const hasSavedEditValue =
      isEdit &&
      !filterChangedByUser &&
      lastAutoCostRef.current === null &&
      Number.isFinite(current) &&
      current > 0;
    if (hasSavedEditValue) return;

    lastAutoCostRef.current = priceEstimate.totalAmount;
    form.setFieldValue("deliveryCostAmount", priceEstimate.totalAmount);
  }, [currency, form, isEdit, isHazmat, manualOverride, priceEstimate, selectedPackage]);

  const handleSelectPackage = (code: LoadPackageType) => {
    form.setFieldValue("type", code);
    const matched = allPackageEstimates?.find((item) => item.packageType === code);
    if (matched) {
      lastAutoCostRef.current = matched.totalAmount;
      form.setFieldValue("deliveryCostAmount", matched.totalAmount);
    }
  };

  // Option của Select Loại đơn hàng hiển thị luôn giá ước tính (hoặc đơn giá/km khi chưa nhập 2 địa chỉ)
  const typeSelectOptions = useMemo(
    () =>
      PACKAGE_CODES.map((code) => {
        const config = LOAD_PACKAGE_RATES[code];
        const tier = config.rates[currency];
        const matched = allPackageEstimates?.find((item) => item.packageType === code);
        const rateSummary = `${formatPricingMoney(tier.baseFee, currency)} + ${formatPricingMoney(tier.ratePerKm, currency)}/km`;
        return {
          value: code,
          label: matched
            ? `${config.label} — ${formatPricingMoney(matched.totalAmount, currency)} (${rateSummary})`
            : `${config.label} — ${rateSummary}`,
        };
      }),
    [allPackageEstimates, currency],
  );

  const costDiffersFromEstimate =
    priceEstimate !== null &&
    Number.isFinite(Number(currentCost)) &&
    Math.abs(Number(currentCost) - priceEstimate.totalAmount) > 0.01;

  const originLabel = formatPlace(originCity, originState, originLine1);
  const destinationLabel = formatPlace(destCity, destState, destLine1);

  return (
    <div
      data-testid="load-route-pricing-panel"
      style={{
        marginBottom: 20,
        padding: 16,
        borderRadius: 8,
        background: "#fafafa",
        border: "1px solid #f0f0f0",
      }}
    >
      {/* Hàng chọn Loại đơn hàng / Gói dịch vụ (kèm giá trực tiếp trong Select) + Tiền tệ + Hazmat */}
      <Row gutter={[16, 8]} align="bottom" style={{ marginBottom: 12 }}>
        <Col xs={24} md={14}>
          <Form.Item
            label="Loại đơn hàng / Gói dịch vụ"
            name="type"
            rules={[{ required: true, message: "Vui lòng chọn loại đơn" }]}
            style={{ marginBottom: 0 }}
          >
            <Select<LoadPackageType>
              options={typeSelectOptions}
              placeholder="Chọn loại đơn hàng / gói dịch vụ"
              onChange={(nextPackage) => handleSelectPackage(nextPackage)}
            />
          </Form.Item>
        </Col>
        <Col xs={12} md={5}>
          <div style={{ fontSize: 12, color: "#666", marginBottom: 6 }}>Đơn vị tiền tệ</div>
          <Select<SupportedPricingCurrency>
            aria-label="Đơn vị tiền tệ cước phí"
            options={CURRENCY_OPTIONS}
            style={{ width: "100%" }}
            value={currency}
            onChange={(nextCurrency) => {
              form.setFieldValue("deliveryCostCurrency", nextCurrency);
            }}
          />
        </Col>
        <Col xs={12} md={5}>
          <div style={{ fontSize: 12, color: "#666", marginBottom: 6 }}>Phụ phí an toàn</div>
          <Button
            aria-label="Phụ phí hàng nguy hiểm"
            aria-pressed={isHazmat}
            block
            danger={isHazmat}
            type={isHazmat ? "primary" : "default"}
            onClick={() => {
              form.setFieldValue("isHazmat", !isHazmat);
            }}
          >
            Hazmat (+20%): {isHazmat ? "Có" : "Không"}
          </Button>
        </Col>
      </Row>

      {/* 4 thẻ so sánh nhanh các gói dịch vụ — bấm vào tự đồng bộ với Select phía trên & điền cước phí */}
      <div
        role="radiogroup"
        aria-label="Chọn gói dịch vụ để tính giá cước"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: 10,
          marginBottom: 12,
        }}
      >
        {PACKAGE_CODES.map((code) => {
          const config = LOAD_PACKAGE_RATES[code];
          const tier = config.rates[currency];
          const estimateForPkg = allPackageEstimates?.find((item) => item.packageType === code);
          const isSelected = selectedPackage === code;

          return (
            <button
              key={code}
              type="button"
              role="radio"
              aria-checked={isSelected}
              data-testid={`pricing-package-card-${code}`}
              onClick={() => handleSelectPackage(code)}
              style={{
                textAlign: "left",
                padding: "10px 12px",
                borderRadius: 8,
                cursor: "pointer",
                background: isSelected ? "#e6f4ff" : "#fff",
                border: isSelected ? "2px solid #1677ff" : "1px solid #d9d9d9",
                transition: "all 0.15s ease",
              }}
            >
              <Flex align="center" justify="space-between" gap={4}>
                <Typography.Text strong style={{ fontSize: 13 }}>
                  {config.label.split(" (")[0]}
                </Typography.Text>
                {isSelected && (
                  <Tag color="blue" style={{ marginInlineEnd: 0, fontSize: 11 }}>
                    Đang chọn
                  </Tag>
                )}
              </Flex>
              <div style={{ fontSize: 11, color: "#666", marginTop: 2 }}>
                {formatPricingMoney(tier.baseFee, currency)} +{" "}
                {formatPricingMoney(tier.ratePerKm, currency)}/km
              </div>
              <div
                style={{
                  marginTop: 6,
                  fontWeight: 700,
                  fontSize: 15,
                  color: isSelected ? "#0958d9" : "#262626",
                }}
              >
                {estimateForPkg
                  ? formatPricingMoney(estimateForPkg.totalAmount, currency)
                  : "Nhập 2 địa chỉ"}
              </div>
            </button>
          );
        })}
      </div>

      {isLoading && (
        <Alert
          message="Đang cập nhật tuyến đường bộ thực tế (OSRM)…"
          showIcon
          style={{ marginBottom: priceEstimate ? 10 : 0 }}
          type="info"
        />
      )}

      {!isLoading && !priceEstimate && (
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          Chọn/nhập 2 địa chỉ lấy hàng và giao hàng ở trên để tự động tính quãng đường (km / mét), điền cự ly và giá cước theo gói.
        </Typography.Text>
      )}

      {priceEstimate && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 12,
            padding: 12,
            background: "#fff",
            borderRadius: 6,
            border: "1px solid #e6f4ff",
          }}
        >
          <div>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Tuyến & quãng đường ước lượng
            </Typography.Text>
            <div style={{ fontSize: 12, color: "#595959", marginBottom: 2 }}>
              {originLabel} → {destinationLabel}
            </div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>
              {formatEstimatedDistance(priceEstimate.distanceMeters)}
            </div>
            <Flex gap={6} wrap="wrap" style={{ marginTop: 4 }}>
              <Tag color={routeDistance?.source === "osrm" ? "blue" : "default"} style={{ marginInlineEnd: 0 }}>
                {routeDistance?.source === "osrm"
                  ? "Đường bộ OSRM"
                  : routeDistance?.source === "fallback"
                    ? "Haversine × 1,25"
                    : "Theo cự ly nhập"}
              </Tag>
              {routeDistance && (
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  ~{formatDurationMinutes(routeDistance.durationMinutes)}
                </Typography.Text>
              )}
            </Flex>
          </div>

          <div>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Chi tiết biểu phí ({priceEstimate.packageLabel})
            </Typography.Text>
            <div style={{ fontSize: 13 }}>
              Phí mở chuyến: <strong>{formatPricingMoney(priceEstimate.baseFee, currency)}</strong>
            </div>
            <div style={{ fontSize: 13 }}>
              Phí quãng đường ({priceEstimate.distanceKm.toLocaleString("vi-VN")} km ×{" "}
              {formatPricingMoney(priceEstimate.ratePerKm, currency)}):{" "}
              <strong>{formatPricingMoney(priceEstimate.distanceFee, currency)}</strong>
            </div>
            {priceEstimate.hazmatSurcharge > 0 && (
              <div style={{ fontSize: 13, color: "#cf1322" }}>
                Phụ phí hàng nguy hiểm (+20%):{" "}
                <strong>{formatPricingMoney(priceEstimate.hazmatSurcharge, currency)}</strong>
              </div>
            )}
          </div>

          <div>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Giá cước đề xuất cho khách
            </Typography.Text>
            <div style={{ fontWeight: 700, fontSize: 18, color: "#1677ff" }}>
              {formatPricingMoney(priceEstimate.totalAmount, currency)}
            </div>
            <Flex gap={8} wrap="wrap" style={{ marginTop: 6 }}>
              {onToggleManualOverride && (
                <Button
                  size="small"
                  type="default"
                  onClick={() => {
                    const nextManual = !manualOverride;
                    onToggleManualOverride(nextManual);
                    if (!nextManual) {
                      if (routeDistance) {
                        lastAutoDistanceRef.current = routeDistance.distanceMiles;
                        form.setFieldValue("distance", routeDistance.distanceMiles);
                      }
                      lastAutoCostRef.current = priceEstimate.totalAmount;
                      form.setFieldValue("deliveryCostAmount", priceEstimate.totalAmount);
                    }
                  }}
                >
                  {manualOverride ? "Khóa tự động tính" : "Sửa tay cước / cự ly"}
                </Button>
              )}
              {costDiffersFromEstimate && (
                <Button
                  size="small"
                  type="link"
                  onClick={() => {
                    lastAutoCostRef.current = priceEstimate.totalAmount;
                    form.setFieldValue("deliveryCostAmount", priceEstimate.totalAmount);
                  }}
                >
                  Áp dụng giá ước tính
                </Button>
              )}
            </Flex>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Cước của form đơn hàng.
 *
 * - Giá do backend tính (POST /api/rating/quote) theo bảng giá của tenant; frontend không
 *   giữ đơn giá hay công thức. Khi đầu vào đổi, giá cũ bị xóa khỏi ô cước ngay để không
 *   lưu nhầm giá hết hiệu lực.
 * - Quãng đường hiển thị km; backend vẫn lưu dặm (`distance`) — đổi ở adapter loadUnits.
 * - Sửa giá tay chỉ dành cho người có quyền `rates:RATE_OVERRIDE` và bắt buộc nhập lý do.
 */
import { useCan } from "@refinedev/core";
import { Alert, Button, Col, Form, Input, Row, Space, Typography, type FormInstance } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { MoneyInput } from "@/components/forms/MoneyInput";
import { NumberInput } from "@/components/forms/NumberInput";
import { LoadQuoteBreakdown } from "@/components/loads/form/LoadQuoteBreakdown";
import { LOAD_PRICING_CURRENCY } from "@/components/loads/form/loadFormConfig";
import { useLoadQuote } from "@/hooks/loads/useLoadQuote";
import { useRouteEstimate } from "@/hooks/routing/useRouteEstimate";
import { coordinateFieldNames, readCoordinate } from "@/utils/forms/coordinateFields";
import { estimateRoadDistanceFallback, METERS_PER_MILE } from "@/utils/loads/loadPricing";
import { coordinatesDiffer } from "@/utils/geo/routeEstimate";

export interface LoadRoutePricingPanelProps {
  /** Ô nằm cùng hàng với cước, ví dụ ghi chú cho tài xế. */
  children?: ReactNode;
  form: FormInstance;
  isEdit?: boolean;
  manualOverride?: boolean;
  onToggleManualOverride?: (nextManual: boolean) => void;
}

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

/** Đổi một trong các ô này thì cước đã lưu không còn đúng. */
const PRICE_INPUT_FIELDS = [...ROUTE_INPUT_FIELDS, "customerId", "requestedPickupDate", "type"];

const roundKm = (meters: number) => Math.round((meters / 1000) * 10) / 10;

export function LoadRoutePricingPanel({
  children,
  form,
  isEdit = false,
  manualOverride = false,
  onToggleManualOverride,
}: LoadRoutePricingPanelProps) {
  const { t } = useTranslation();
  const watchOptions = { form, preserve: true };
  const originLat = Form.useWatch("originLocationLatitude", watchOptions);
  const originLng = Form.useWatch("originLocationLongitude", watchOptions);
  const destLat = Form.useWatch("destinationLocationLatitude", watchOptions);
  const destLng = Form.useWatch("destinationLocationLongitude", watchOptions);
  const customerId = Form.useWatch("customerId", watchOptions);
  const pickupDate = toBusinessDate(Form.useWatch("requestedPickupDate", watchOptions));
  const serviceType = Form.useWatch("type", watchOptions) as string | undefined;
  const currentAmount = Form.useWatch("deliveryCostAmount", watchOptions) as number | undefined;
  const overrideAccess = useCan({ resource: "rates", action: "RATE_OVERRIDE" });
  const canOverride = Boolean(overrideAccess.data?.can);

  const origin = useMemo(
    () => readCoordinate({ originLocationLatitude: originLat, originLocationLongitude: originLng }, "originLocation"),
    [originLat, originLng],
  );
  const destination = useMemo(
    () => readCoordinate({ destinationLocationLatitude: destLat, destinationLocationLongitude: destLng }, "destinationLocation"),
    [destLat, destLng],
  );
  const hasRoute = coordinatesDiffer(origin, destination);

  // Khi sửa, giữ cước và cự ly đã lưu cho tới khi người dùng đổi đầu vào tính giá.
  const keepsSavedPrice = isEdit && !form.isFieldsTouched(PRICE_INPUT_FIELDS);

  // L-08: nhớ giá đã lưu của tuyến cũ để giữ lại trên màn hình khi tuyến đổi và chưa báo giá được.
  const savedAmountRef = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (isEdit && keepsSavedPrice && typeof currentAmount === "number" && Number.isFinite(currentAmount)) {
      savedAmountRef.current = currentAmount;
    }
  }, [currentAmount, isEdit, keepsSavedPrice]);

  const quoteState = useLoadQuote({
    customerId: keepsSavedPrice ? undefined : customerId,
    pickupDate,
    currency: LOAD_PRICING_CURRENCY,
    service: serviceType,
    origin,
    destination,
  });
  const { estimate: clientRoute } = useRouteEstimate(origin, destination, { includeGeometry: true });

  // Ưu tiên quãng đường máy chủ dùng để tính giá; nếu chưa có thì dùng tuyến OSRM hoặc đường chim bay nhân hệ số.
  const serverMeters = quoteState.quote?.route?.distanceMeters;
  const meters = useMemo(() => {
    if (serverMeters !== undefined) return Number(serverMeters);
    if (!hasRoute) return null;
    if (clientRoute) return Math.round(clientRoute.distanceMiles * METERS_PER_MILE);
    return estimateRoadDistanceFallback(origin, destination)?.distanceMeters ?? null;
  }, [clientRoute, destination, hasRoute, origin, serverMeters]);

  useEffect(() => {
    if (manualOverride || keepsSavedPrice || meters === null) return;
    form.setFieldValue("distanceKm", roundKm(meters));
  }, [form, keepsSavedPrice, manualOverride, meters]);

  const { status, quote } = quoteState;
  const isStaleSavedEdit = isEdit && !keepsSavedPrice && !manualOverride && !(status === "ready" && quote);

  useEffect(() => {
    if (manualOverride || keepsSavedPrice) return;
    if (status === "ready" && quote) {
      form.setFieldValue("deliveryCostAmount", Number(quote.subtotal));
      form.setFieldValue("pricingQuote", quote);
      return;
    }
    form.setFieldValue("pricingQuote", undefined);
    // L-08: khi đang sửa đơn mà đổi tuyến nhưng chưa có báo giá mới, giữ lại giá của tuyến cũ để không xóa trắng màn.
    if (isEdit) {
      if (savedAmountRef.current !== undefined) {
        form.setFieldValue("deliveryCostAmount", savedAmountRef.current);
      }
      return;
    }
    form.setFieldValue("deliveryCostAmount", undefined);
  }, [form, isEdit, keepsSavedPrice, manualOverride, quote, status]);

  const priceSource = manualOverride
    ? "manual"
    : keepsSavedPrice
      ? "saved"
      : isStaleSavedEdit
        ? "staleSaved"
        : "quoted";
  const lock = manualOverride ? {} : { readOnly: true, variant: "filled" as const };

  return (
    <div data-testid="load-route-pricing-panel">
      <Form.Item hidden name="deliveryCostCurrency"><Input /></Form.Item>
      {/* Đăng ký field để onFinish trả về báo giá (antd chỉ trả các field có Form.Item);
          thiếu nó payload mất `pricing` và backend coi giá là chưa kiểm chứng. */}
      <Form.Item hidden name="pricingQuote" noStyle />
      <Row gutter={[16, 0]}>
        <Col md={8} xs={24}>
          <Form.Item
            extra={
              <Space size={12} wrap>
                {isStaleSavedEdit ? (
                  <Button
                    data-testid="load-price-requote"
                    onClick={quoteState.retry}
                    size="small"
                    style={{ paddingInline: 0 }}
                    type="link"
                  >
                    {t("loadForm.price.requote")}
                  </Button>
                ) : null}
                {onToggleManualOverride && canOverride ? (
                  <Button
                    onClick={() => {
                      const next = !manualOverride;
                      form.setFieldValue(next ? "pricingQuote" : "priceOverrideReason", undefined);
                      onToggleManualOverride(next);
                    }}
                    size="small"
                    style={{ paddingInline: 0 }}
                    type="link"
                  >
                    {t(manualOverride ? "loadForm.price.useQuote" : "loadForm.price.override")}
                  </Button>
                ) : null}
              </Space>
            }
            label={t(`loadForm.price.amount.${priceSource}`)}
            name="deliveryCostAmount"
            rules={[
              { required: true, message: t("loadForm.price.required") },
              {
                validator: async () => {
                  if (isStaleSavedEdit) {
                    throw new Error(t("loadForm.price.staleRouteRequiresQuote"));
                  }
                },
              },
            ]}
          >
            <MoneyInput currency={LOAD_PRICING_CURRENCY} {...lock} />
          </Form.Item>
        </Col>
        <Col md={8} xs={24}>
          <Form.Item
            label={t("loadForm.price.distance")}
            name="distanceKm"
            rules={[
              { required: true, message: t("loadForm.price.distanceRequired") },
              { type: "number", min: 0.1, message: t("loadForm.price.distancePositive") },
            ]}
          >
            <NumberInput precision={1} unit="km" {...lock} />
          </Form.Item>
        </Col>
        {children}
        {manualOverride ? (
          isEdit ? (
            <Col span={24} style={{ marginBottom: 12 }}>
              <Alert
                data-testid="load-edit-override-note"
                message={t("loadForm.price.editOverrideReasonNote")}
                showIcon
                type="info"
              />
            </Col>
          ) : (
            <Col span={24}>
              <Form.Item
                label={t("loadForm.price.reason")}
                name="priceOverrideReason"
                rules={[{ required: true, whitespace: true, message: t("loadForm.price.reasonRequired") }]}
              >
                <Input.TextArea maxLength={500} placeholder={t("loadForm.price.reasonPlaceholder")} rows={2} />
              </Form.Item>
            </Col>
          )
        ) : null}
      </Row>
      {keepsSavedPrice ? (
        <Typography.Text type="secondary">{t("loadForm.price.keepsSaved")}</Typography.Text>
      ) : manualOverride ? null : (
        <LoadQuoteBreakdown
          {...quoteState}
          onRetry={quoteState.retry}
          showDraftHint={!isEdit && !canOverride}
        />
      )}
    </div>
  );
}

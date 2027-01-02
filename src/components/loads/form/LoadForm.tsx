/**
 * LoadForm — form tạo và sửa đơn hàng trên một trang: khách và tuyến, hàng hóa, cước và ghi chú,
 * bên phải là phần tóm tắt cùng các nút lưu.
 *
 * Giao diện dùng km/kg/m³ (`distanceKm`, `weightKg`, `volumeM3`); trang gọi `toLoadApiUnits`
 * trước khi gửi và `fromLoadApiUnits` khi nạp bản ghi.
 */
import { Card, Col, Flex, Form, Input, Row } from "antd";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { LOAD_FORM_DEFAULTS, loadCreateDefaults } from "@/components/loads/form/loadFormConfig";
import { LoadCargoSection } from "@/components/loads/form/LoadCargoSection";
import { LoadGeneralSection } from "@/components/loads/form/LoadGeneralSection";
import { LoadRoutePricingPanel } from "@/components/loads/form/LoadRoutePricingPanel";
import { LoadSummaryPanel } from "@/components/loads/form/LoadSummaryPanel";
import type { EntityFormProps } from "@/types/crud/entityForm.types";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { loadRouteName } from "@/utils/loads/loadRouteName";

export interface LoadFormProps
  extends Pick<EntityFormProps, "disabled" | "form" | "initialValues" | "isEdit" | "onFinish" | "onValuesChange"> {
  /** Mở trong ngăn 680px: xếp một cột, phần tóm tắt nằm cuối form và nút nằm ở chân ngăn. */
  inDrawer?: boolean;
  /** Thông báo cho ngăn biết đơn đã đủ điều kiện xếp xe hay chưa. */
  onReadyChange?: (isReady: boolean) => void;
  /** Các nút lưu dưới phần tóm tắt (khi mở trang đầy đủ); `isReady` là đơn đã đủ thông tin để xếp xe. */
  renderActions?: (isReady: boolean) => ReactNode;
}

export const LoadForm = ({
  disabled,
  form,
  inDrawer = false,
  initialValues,
  isEdit = false,
  onFinish,
  onReadyChange,
  onValuesChange,
  renderActions,
}: LoadFormProps) => {
  const { t } = useTranslation();
  const [manualPricingOverride, setManualPricingOverride] = useState(false);
  const defaultValues = useMemo(
    () => ({ ...(isEdit ? LOAD_FORM_DEFAULTS : loadCreateDefaults()), ...initialValues }),
    [initialValues, isEdit],
  );

  // L-08: nhớ xem tên đơn ban đầu là do người dùng tự đặt hay tự sinh theo tuyến.
  const initialName = String(initialValues?.name ?? "").trim();
  const initialAutoName = initialValues ? loadRouteName(initialValues) : "";
  const isCustomNameRef = useRef(Boolean(isEdit && initialName && initialAutoName && initialName !== initialAutoName));
  useEffect(() => {
    isCustomNameRef.current = Boolean(isEdit && initialName && initialAutoName && initialName !== initialAutoName);
  }, [initialAutoName, initialName, isEdit]);

  const watchOptions = { form, preserve: true };
  const originCity = Form.useWatch("originAddressCity", watchOptions);
  const originLine1 = Form.useWatch("originAddressLine1", watchOptions);
  const destCity = Form.useWatch("destinationAddressCity", watchOptions);
  const destLine1 = Form.useWatch("destinationAddressLine1", watchOptions);

  // L-08: khi sửa tuyến mà người dùng chưa tự đặt tên đơn, cập nhật tên tự sinh theo tuyến mới.
  useEffect(() => {
    if (!isEdit || isCustomNameRef.current) return;
    const nextName = loadRouteName({
      destinationAddressCity: destCity,
      destinationAddressLine1: destLine1,
      originAddressCity: originCity,
      originAddressLine1: originLine1,
    });
    if (!nextName) return;
    const currentName = String(form.getFieldValue("name") ?? "").trim();
    if (currentName !== nextName) {
      form.setFieldValue("name", nextName);
    }
  }, [destCity, destLine1, form, isEdit, originCity, originLine1]);

  const handleValuesChange = (changed: Record<string, unknown>, all: Record<string, unknown>) => {
    if ("name" in changed) {
      const typed = String(changed.name ?? "").trim();
      const routeName = loadRouteName(all);
      isCustomNameRef.current = Boolean(typed && typed !== routeName);
    }
    onValuesChange?.(changed, all);
  };

  const handleFinish = (values: Record<string, unknown>) => {
    const rawName = String(values.name ?? "").trim();
    const routeName = loadRouteName(values);
    const name = !rawName || (isEdit && !isCustomNameRef.current && routeName) ? routeName || rawName : rawName;
    onFinish?.({ ...values, name });
  };

  return (
    <Form
      disabled={disabled ?? false}
      form={form}
      initialValues={defaultValues}
      layout="vertical"
      onFinish={handleFinish}
      onKeyDown={preventEnterSubmit}
      onValuesChange={handleValuesChange}
      scrollToFirstError={{ behavior: "smooth", block: "center" }}
      validateTrigger="onBlur"
    >
      <Form.Item hidden name="isInProximity"><Input /></Form.Item>
      <Form.Item hidden name="expectedVersion"><Input /></Form.Item>

      <Row gutter={[16, 16]}>
        <Col lg={inDrawer ? 24 : 17} xs={24}>
          <Flex gap={16} vertical>
            <LoadGeneralSection form={form} isEdit={isEdit} />
            <LoadCargoSection form={form} isEdit={isEdit} />
            <Card title={t("loadForm.price.title")}>
              <LoadRoutePricingPanel
                form={form}
                isEdit={isEdit}
                manualOverride={manualPricingOverride}
                onToggleManualOverride={setManualPricingOverride}
              >
                <Col md={inDrawer ? 24 : 8} xs={24}>
                  <Form.Item
                    label={t("loadForm.notes.label")}
                    name="notes"
                    rules={[{ max: 2000, message: t("loadForm.maxLength", { max: 2000 }) }]}
                  >
                    <Input.TextArea autoSize={{ minRows: 1, maxRows: 6 }} placeholder={t("loadForm.notes.placeholder")} />
                  </Form.Item>
                </Col>
              </LoadRoutePricingPanel>
            </Card>
          </Flex>
        </Col>
        <Col lg={inDrawer ? 24 : 7} xs={24}>
          <div className={inDrawer ? undefined : "form-aside"}>
            <LoadSummaryPanel
              form={form}
              isEdit={isEdit}
              onReadyChange={onReadyChange}
              renderActions={inDrawer ? undefined : renderActions}
            />
          </div>
        </Col>
      </Row>
    </Form>
  );
};

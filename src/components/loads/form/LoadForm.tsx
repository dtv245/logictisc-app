/**
 * LoadForm — form tạo và sửa đơn hàng trên một trang: khách và tuyến, hàng hóa, cước và ghi chú,
 * bên phải là phần tóm tắt cùng các nút lưu.
 *
 * Giao diện dùng km/kg/m³ (`distanceKm`, `weightKg`, `volumeM3`); trang gọi `toLoadApiUnits`
 * trước khi gửi và `fromLoadApiUnits` khi nạp bản ghi.
 */
import { Card, Col, Flex, Form, Input, Row } from "antd";
import { useMemo, useState, type ReactNode } from "react";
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
  /** Các nút lưu dưới phần tóm tắt; `isReady` là đơn đã đủ thông tin để xếp xe. */
  renderActions: (isReady: boolean) => ReactNode;
}

export const LoadForm = ({
  disabled,
  form,
  initialValues,
  isEdit = false,
  onFinish,
  onValuesChange,
  renderActions,
}: LoadFormProps) => {
  const { t } = useTranslation();
  const [manualPricingOverride, setManualPricingOverride] = useState(false);
  const defaultValues = useMemo(
    () => ({ ...(isEdit ? LOAD_FORM_DEFAULTS : loadCreateDefaults()), ...initialValues }),
    [initialValues, isEdit],
  );

  const handleFinish = (values: Record<string, unknown>) => {
    const name = String(values.name ?? "").trim() || loadRouteName(values);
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
      onValuesChange={onValuesChange}
      scrollToFirstError={{ behavior: "smooth", block: "center" }}
      validateTrigger="onBlur"
    >
      <Form.Item hidden name="isInProximity"><Input /></Form.Item>
      <Form.Item hidden name="expectedVersion"><Input /></Form.Item>

      <Row gutter={[16, 16]}>
        <Col lg={17} xs={24}>
          <Flex gap={16} vertical>
            <LoadGeneralSection form={form} isEdit={isEdit} />
            <LoadCargoSection form={form} isEdit={isEdit} />
            <Card title={t("loadForm.price.title")}>
              <LoadRoutePricingPanel
                form={form}
                isEdit={isEdit}
                manualOverride={manualPricingOverride}
                // PUT /api/loads chưa nhận lý do sửa giá, nên chỉ cho nhập giá tay lúc tạo đơn.
                {...(isEdit ? {} : { onToggleManualOverride: setManualPricingOverride })}
              >
                <Col md={8} xs={24}>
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
        <Col lg={7} xs={24}>
          <div className="form-aside">
            <LoadSummaryPanel form={form} isEdit={isEdit} renderActions={renderActions} />
          </div>
        </Col>
      </Row>
    </Form>
  );
};

import { Col, Form, Input, Row } from "antd";
import { useTranslation } from "react-i18next";

import { EntityPicker } from "@/components/forms/EntityPicker";
import { FormFooterBar } from "@/components/forms/FormFooterBar";
import { FormSection } from "@/components/forms/FormSection";
import { NumberInput } from "@/components/forms/NumberInput";
import type { EntityFormProps } from "@/types/crud/entityForm.types";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { positiveNumberRule } from "@/utils/forms/fieldValidators";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { numberedLabel } from "@/utils/forms/relationLabels";
import { loadStatusLabel } from "@/utils/loads/loadStatusLabel";
import { unattachableLoadReason } from "@/utils/trips/attachableLoad";
import { truckStatusLabel } from "@/utils/trucks/truckDisplay";

/**
 * TripForm — Form dùng chung cho popup tạo nhanh, trang tạo và trang sửa chuyến.
 * - Giao diện nhập quãng đường bằng km (đổi sang dặm ở lớp submit theo hợp đồng backend).
 * - Trạng thái luôn ẩn, chuyến mới là `PLANNED` (BIZ-01); đổi trạng thái đi qua lệnh nghiệp vụ.
 * - Hỗ trợ chọn tùy chọn một đơn hàng (Load) để gắn ngay sau khi tạo chuyến.
 */
export const TripForm = ({
  form,
  formId,
  initialValues,
  onFinish,
  onValuesChange,
  saveButtonProps,
  isEdit = false,
  isModal = false,
  disabled = false,
  onCancel,
}: EntityFormProps) => {
  const { i18n, t } = useTranslation();
  const locale = toIntlLocale(i18n.language);

  const defaultValues = {
    status: "PLANNED",
    ...initialValues,
  };

  const truckSubLabel = (record: Record<string, unknown>): string | undefined => {
    const parts: string[] = [];
    if (record.status) parts.push(truckStatusLabel(String(record.status), t));
    if (typeof record.vehicleCapacity === "number" && record.vehicleCapacity > 0) {
      parts.push(`${record.vehicleCapacity.toLocaleString(locale)} kg`);
    }
    return parts.length > 0 ? parts.join(" · ") : undefined;
  };

  const loadSubLabel = (record: Record<string, unknown>): string | undefined => {
    const status = record.status ? loadStatusLabel(String(record.status), t) : undefined;
    const customer = typeof record.customerName === "string" && record.customerName.trim() ? record.customerName.trim() : undefined;
    const parts = [status, customer].filter(Boolean);
    return parts.length > 0 ? parts.join(" · ") : undefined;
  };

  return (
    <Form
      disabled={disabled}
      form={form}
      id={formId}
      initialValues={defaultValues}
      layout="vertical"
      onFinish={onFinish}
      onKeyDown={preventEnterSubmit}
      onValuesChange={onValuesChange}
      scrollToFirstError
      validateTrigger="onBlur"
    >
      <div style={isModal ? undefined : { maxWidth: 880, margin: "0 auto" }}>
        <FormSection
          title={t("trips.form.sectionInfoTitle")}
          description={t("trips.form.sectionInfoDesc")}
        >
          <Row gutter={[16, 0]}>
            <Col span={24}>
              <Form.Item
                label={t("trips.form.nameLabel")}
                name="name"
                rules={[
                  {
                    required: true,
                    whitespace: true,
                    message: t("trips.form.nameRequired"),
                  },
                ]}
              >
                <Input placeholder={t("trips.form.namePlaceholder")} />
              </Form.Item>
            </Col>

            <Form.Item name="status" hidden>
              <Input />
            </Form.Item>

            <Col xs={24} sm={12}>
              <Form.Item
                label={t("trips.form.distanceLabel")}
                name="totalDistanceKm"
                rules={[
                  {
                    required: true,
                    message: t("trips.form.distanceRequired"),
                  },
                  positiveNumberRule(t("forms.validation.positive")),
                ]}
              >
                <NumberInput placeholder="240" precision={1} unit="km" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item
                extra={isEdit ? t("trips.form.truckEditExtra") : t("trips.form.truckExtra")}
                label={t("trips.form.truckLabel")}
                name="truckId"
              >
                <EntityPicker
                  labelFormat={(r) =>
                    r.number ? `${r.number}${r.licensePlate ? ` (${r.licensePlate})` : ""}` : String(r.id ?? "")
                  }
                  placeholder={t("trips.form.truckPlaceholder")}
                  resource="trucks"
                  subLabelFormat={truckSubLabel}
                />
              </Form.Item>
            </Col>
          </Row>
        </FormSection>

        {!isEdit ? (
          <FormSection
            title={t("trips.form.sectionLoadTitle")}
            description={t("trips.form.sectionLoadDesc")}
          >
            <Row gutter={[16, 0]}>
              <Col span={24}>
                <Form.Item
                  extra={t("trips.form.initialLoadExtra")}
                  label={t("trips.form.initialLoadLabel")}
                  name="initialLoadId"
                >
                  <EntityPicker
                    infiniteScroll
                    labelFormat={numberedLabel}
                    optionDisabled={(record) => unattachableLoadReason(record, t)}
                    placeholder={t("trips.form.initialLoadPlaceholder")}
                    resource="loads"
                    subLabelFormat={loadSubLabel}
                  />
                </Form.Item>
              </Col>
            </Row>
          </FormSection>
        ) : null}

        {!isModal ? (
          <FormFooterBar
            isLoading={disabled}
            onCancel={onCancel}
            saveButtonProps={saveButtonProps}
            saveText={isEdit ? t("trips.form.saveAction") : t("trips.form.createAction")}
          />
        ) : null}
      </div>
    </Form>
  );
};

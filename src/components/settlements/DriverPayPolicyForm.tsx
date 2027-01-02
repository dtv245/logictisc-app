import { Alert, Col, Form, Input, Radio, Row, type FormInstance } from "antd";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { EntityPicker } from "@/components/forms/EntityPicker";
import { FormSection } from "@/components/forms/FormSection";
import { MoneyInput } from "@/components/forms/MoneyInput";
import { NumberInput } from "@/components/forms/NumberInput";
import { PayPolicyPeriodFields } from "@/components/settlements/PayPolicyPeriodFields";
import { PayPolicyRateFields } from "@/components/settlements/PayPolicyRateFields";
import { DEFAULT_CURRENCY } from "@/constants/currency";
import type {
  DriverPayPolicyFormValues,
  DriverPayPolicyRequest,
  DriverPayPolicyView,
} from "@/types/drivers/driverPayPolicy.dto";
import { toPayPolicyFormValues, toPayPolicyRequest } from "@/utils/drivers/driverPayPolicy";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { numberRangeRule } from "@/utils/forms/fieldValidators";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { driverLabel } from "@/utils/forms/relationLabels";

export interface DriverPayPolicyFormProps {
  /** Hộp nhập giữ form để gắn lỗi backend vào đúng ô. */
  form: FormInstance<DriverPayPolicyFormValues>;
  /** Nút gửi nằm ở chân popup nên nối với form qua id. */
  formId: string;
  disabled?: boolean;
  /** Có giá trị thì form tạo phiên bản kế tiếp: mã và phạm vi giữ nguyên. */
  previousPolicy?: DriverPayPolicyView;
  onSubmit: (request: DriverPayPolicyRequest) => void;
  onValuesChange?: () => void;
}

/** Km thực tế chưa có nơi nhập, nên chính sách mới mặc định tính theo km kế hoạch. */
const NEW_POLICY: Partial<DriverPayPolicyFormValues> = {
  isDefaultScope: true,
  payMethod: "PER_MILE",
  mileageBasis: "PLANNED_ALL_MILES",
  currency: DEFAULT_CURRENCY,
};

/** Form chính sách trả lương, dùng cho cả tạo mới và tạo phiên bản kế tiếp. */
export const DriverPayPolicyForm = ({
  form,
  formId,
  disabled,
  previousPolicy,
  onSubmit,
  onValuesChange,
}: DriverPayPolicyFormProps) => {
  const { i18n, t } = useTranslation();
  const isDefaultScope = Form.useWatch("isDefaultScope", form);
  const currency = Form.useWatch("currency", form);
  const isNewVersion = previousPolicy !== undefined;
  const initialValues = useMemo(
    () => (previousPolicy ? toPayPolicyFormValues(previousPolicy) : NEW_POLICY),
    [previousPolicy],
  );

  return (
    <Form
      disabled={disabled}
      form={form}
      id={formId}
      initialValues={initialValues}
      layout="vertical"
      onFinish={(values) => onSubmit(toPayPolicyRequest(values, previousPolicy))}
      onKeyDown={preventEnterSubmit}
      onValuesChange={onValuesChange}
      scrollToFirstError
      validateTrigger="onBlur"
    >
      <Alert
        description={
          previousPolicy
            ? t("settlements.newVersionNotice", {
                from: formatDateOnly(previousPolicy.effectiveFrom, { locale: toIntlLocale(i18n.language) }),
                version: previousPolicy.policyVersion,
              })
            : undefined
        }
        message={t("settlements.policyLockedNotice")}
        showIcon
        style={{ marginBottom: 24 }}
        type="info"
      />

      <FormSection
        description={t("settlements.policyIdentificationHint")}
        title={t("settlements.policyIdentification")}
      >
        <Row gutter={[16, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="policyCode"
              label={t("settlements.policyCode")}
              rules={[
                { required: true, whitespace: true, message: t("settlements.policyCodeRequired") },
                { max: 80, message: t("settlements.policyCodeMax") },
              ]}
            >
              <Input disabled={isNewVersion} placeholder={t("settlements.policyCodePlaceholder")} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              name="name"
              label={t("settlements.policyName")}
              rules={[
                { required: true, whitespace: true, message: t("settlements.policyNameRequired") },
                { max: 200, message: t("settlements.policyNameMax") },
              ]}
            >
              <Input placeholder={t("settlements.policyNamePlaceholder")} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={isDefaultScope === false ? 12 : 24}>
            <Form.Item name="isDefaultScope" label={t("settlements.scopeType")}>
              <Radio.Group
                disabled={isNewVersion}
                options={[
                  { label: t("settlements.defaultAllDrivers"), value: true },
                  { label: t("settlements.specificDriver"), value: false },
                ]}
              />
            </Form.Item>
          </Col>
          {isDefaultScope === false && (
            <Col xs={24} sm={12}>
              <Form.Item
                name="driverId"
                label={t("settlements.driver")}
                rules={[{ required: true, message: t("settlements.driverIdRequired") }]}
              >
                <EntityPicker
                  disabled={isNewVersion}
                  labelFormat={driverLabel}
                  placeholder={t("settlements.filters.selectDriver")}
                  required
                  resource="drivers"
                />
              </Form.Item>
            </Col>
          )}
        </Row>
      </FormSection>

      <FormSection description={t("settlements.rateMethodHint")} title={t("settlements.rateMethod")}>
        <PayPolicyRateFields />
      </FormSection>

      <FormSection
        description={t("settlements.effectiveValidityHint")}
        title={t("settlements.effectiveValidity")}
      >
        <PayPolicyPeriodFields previousFrom={previousPolicy?.effectiveFrom} />
      </FormSection>

      <FormSection
        description={t("settlements.accessorialHint")}
        title={t("settlements.detentionAndAccessorial")}
      >
        <Row gutter={[16, 0]}>
          <Col xs={24} sm={8}>
            <Form.Item name="detentionRate" label={t("settlements.detentionRate")}>
              <MoneyInput currency={currency} per={t("settlements.units.HOUR")} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={8}>
            <Form.Item
              name="detentionFreeMinutes"
              label={t("settlements.detentionFreeMinutes")}
              rules={[numberRangeRule({ message: t("forms.validation.nonNegative"), min: 0 })]}
            >
              <NumberInput precision={0} unit={t("settlements.units.MINUTE")} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={8}>
            <Form.Item
              name="detentionBlockMinutes"
              label={t("settlements.detentionBlockMinutes")}
              rules={[numberRangeRule({ message: t("forms.validation.minValue", { min: 1 }), min: 1 })]}
            >
              <NumberInput precision={0} unit={t("settlements.units.MINUTE")} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="layoverRate" label={t("settlements.layoverRate")}>
              <MoneyInput currency={currency} per={t("settlements.units.NIGHT")} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="stopPayRate" label={t("settlements.stopPayRate")}>
              <MoneyInput currency={currency} per={t("settlements.units.STOP")} />
            </Form.Item>
          </Col>
        </Row>
      </FormSection>
    </Form>
  );
};

import { Col, Form, Row, Select } from "antd";
import { useTranslation } from "react-i18next";

import { MoneyInput } from "@/components/forms/MoneyInput";
import { NumberInput } from "@/components/forms/NumberInput";
import { CURRENCY_OPTIONS, DEFAULT_CURRENCY } from "@/constants/currency";
import { MILEAGE_BASES, PAY_METHODS, PAY_RATES, REVENUE_BASES } from "@/constants/driverPayPolicy";
import type { DriverPayPolicyFormValues } from "@/types/drivers/driverPayPolicy.dto";
import { perKmFractionDigits } from "@/utils/drivers/driverPayPolicy";

/** Phương thức tính lương, loại tiền và mức trả tương ứng. */
export const PayPolicyRateFields = () => {
  const { t } = useTranslation();
  const form = Form.useFormInstance<DriverPayPolicyFormValues>();
  const payMethod = Form.useWatch("payMethod", form);
  const currency = Form.useWatch("currency", form) ?? DEFAULT_CURRENCY;
  const mileageBasis = Form.useWatch("mileageBasis", form);
  const revenueBasis = Form.useWatch("revenueBasis", form);

  const isPerDistance = payMethod === "PER_MILE";
  const isRevenueShare = payMethod === "PERCENT_REVENUE";
  const rate = payMethod && payMethod !== "PERCENT_REVENUE" ? PAY_RATES[payMethod] : undefined;
  // Có thêm ô cơ sở tính thì xếp 2 × 2, còn lại ba ô nằm một hàng.
  const span = isPerDistance || isRevenueShare ? 12 : 8;

  return (
    <Row gutter={[24, 0]}>
      <Col xs={24} sm={span}>
        <Form.Item
          name="payMethod"
          label={t("settlements.payMethod")}
          rules={[{ required: true, message: t("settlements.payMethodRequired") }]}
        >
          <Select
            options={PAY_METHODS.map((value) => ({ value, label: t(`settlements.payMethods.${value}`) }))}
          />
        </Form.Item>
      </Col>

      <Col xs={24} sm={span}>
        <Form.Item
          name="currency"
          label={t("settlements.currency")}
          rules={[{ required: true, message: t("settlements.currencyRequired") }]}
        >
          <Select options={CURRENCY_OPTIONS} />
        </Form.Item>
      </Col>

      {rate && (
        <Col xs={24} sm={span}>
          <Form.Item
            // Mỗi phương thức một ô riêng, đổi phương thức không mang theo số của ô cũ.
            key={rate.field}
            name={isPerDistance ? "perKmRate" : rate.field}
            label={t(`settlements.${rate.field}`)}
            rules={[{ required: true, message: t("settlements.rateRequired") }]}
          >
            <MoneyInput
              currency={currency}
              per={t(`settlements.units.${rate.unit}`)}
              precision={isPerDistance ? perKmFractionDigits(currency) : undefined}
            />
          </Form.Item>
        </Col>
      )}

      {isPerDistance && (
        <Col xs={24} sm={span}>
          <Form.Item
            name="mileageBasis"
            extra={mileageBasis && t(`settlements.mileageBasisHints.${mileageBasis}`)}
            label={t("settlements.mileageBasis")}
            rules={[{ required: true, message: t("settlements.mileageBasisRequired") }]}
          >
            <Select
              options={MILEAGE_BASES.map((value) => ({ value, label: t(`settlements.mileageBases.${value}`) }))}
            />
          </Form.Item>
        </Col>
      )}

      {isRevenueShare && (
        <>
          <Col xs={24} sm={span}>
            <Form.Item
              name="revenuePercentageInput"
              label={t("settlements.revenuePercentage")}
              rules={[
                { required: true, message: t("settlements.percentageRequired") },
                { type: "number", min: 0, max: 100, message: t("settlements.percentageRange") },
              ]}
            >
              <NumberInput max={100} min={0} precision={2} unit="%" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={span}>
            <Form.Item
              name="revenueBasis"
              extra={revenueBasis && t(`settlements.revenueBasisHints.${revenueBasis}`)}
              label={t("settlements.revenueBasis")}
              rules={[{ required: true, message: t("settlements.revenueBasisRequired") }]}
            >
              <Select
                options={REVENUE_BASES.map((value) => ({ value, label: t(`settlements.revenueBases.${value}`) }))}
              />
            </Form.Item>
          </Col>
        </>
      )}
    </Row>
  );
};

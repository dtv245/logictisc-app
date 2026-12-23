import { Col, Form, InputNumber, Row, Select } from "antd";
import { useTranslation } from "react-i18next";

import { MILEAGE_BASES, PAY_METHODS, REVENUE_BASES } from "@/constants/driverPayPolicy";

interface PayPolicyRateFieldsProps {
  payMethod: "PER_MILE" | "PER_LOAD" | "PERCENT_REVENUE" | "HOURLY" | "DAILY" | "FLAT_RATE";
}

/** Cách tính lương và đơn giá tương ứng. */
export const PayPolicyRateFields = ({ payMethod }: PayPolicyRateFieldsProps) => {
  const { t } = useTranslation();

  return (
    <Row gutter={16}>
      <Col xs={24} md={12}>
        <Form.Item
          name="payMethod"
          label={t("settlements.payMethod", "Pay Method")}
          rules={[{ required: true, message: t("settlements.payMethodRequired", "Pay method is required") }]}
        >
          <Select
            options={PAY_METHODS.map((m) => ({
              value: m,
              label: t(`settlements.payMethod_${m}`, m),
            }))}
          />
        </Form.Item>
      </Col>

      {/* Pay Method Dependent Fields */}
      {payMethod === "PER_MILE" && (
        <>
          <Col xs={24} md={6}>
            <Form.Item
              name="perMileRate"
              label={t("settlements.perMileRate", "Per Mile Rate")}
              rules={[{ required: true, message: t("settlements.rateRequired", "Rate is required") }]}
            >
              <InputNumber
                min={0}
                step={0.01}
                precision={4}
                style={{ width: "100%" }}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={6}>
            <Form.Item
              name="mileageBasis"
              label={t("settlements.mileageBasis", "Mileage Basis")}
              rules={[{ required: true, message: t("settlements.mileageBasisRequired", "Mileage basis required") }]}
            >
              <Select
                options={MILEAGE_BASES.map((b) => ({
                  value: b,
                  label: b,
                }))}
              />
            </Form.Item>
          </Col>
        </>
      )}

      {payMethod === "PER_LOAD" && (
        <Col xs={24} md={12}>
          <Form.Item
            name="perLoadRate"
            label={t("settlements.perLoadRate", "Per Load Rate")}
            rules={[{ required: true, message: t("settlements.rateRequired", "Rate is required") }]}
          >
            <InputNumber
              min={0}
              step={1}
              precision={2}
              style={{ width: "100%" }}
            />
          </Form.Item>
        </Col>
      )}

      {payMethod === "PERCENT_REVENUE" && (
        <>
          <Col xs={24} md={6}>
            <Form.Item
              name="revenuePercentageInput"
              label={t("settlements.revenuePercentage", "Revenue Percentage (%)")}
              extra={t("settlements.percentageExtra", "Enter percentage (e.g. 25 for 25%, transport is 0.25)")}
              rules={[
                { required: true, message: t("settlements.percentageRequired", "Percentage is required") },
                {
                  type: "number",
                  min: 0,
                  max: 100,
                  message: t("settlements.percentageRange", "Must be between 0% and 100%"),
                },
              ]}
            >
              <InputNumber<number>
                min={0}
                max={100}
                step={0.5}
                precision={2}
                formatter={(value) => `${value}%`}
                parser={(value) => (value ? Number(value.replace("%", "")) : 0)}
                style={{ width: "100%" }}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={6}>
            <Form.Item
              name="revenueBasis"
              label={t("settlements.revenueBasis", "Revenue Basis")}
              rules={[{ required: true }]}
            >
              <Select
                options={REVENUE_BASES.map((b) => ({
                  value: b,
                  label: b,
                }))}
              />
            </Form.Item>
          </Col>
        </>
      )}

      {payMethod === "HOURLY" && (
        <Col xs={24} md={12}>
          <Form.Item
            name="hourlyRate"
            label={t("settlements.hourlyRate", "Hourly Rate")}
            rules={[{ required: true, message: t("settlements.rateRequired", "Rate is required") }]}
          >
            <InputNumber
              min={0}
              step={1}
              precision={2}
              style={{ width: "100%" }}
            />
          </Form.Item>
        </Col>
      )}

      {payMethod === "DAILY" && (
        <Col xs={24} md={12}>
          <Form.Item
            name="dailyRate"
            label={t("settlements.dailyRate", "Daily Rate")}
            rules={[{ required: true, message: t("settlements.rateRequired", "Rate is required") }]}
          >
            <InputNumber
              min={0}
              step={1}
              precision={2}
              style={{ width: "100%" }}
            />
          </Form.Item>
        </Col>
      )}

      {payMethod === "FLAT_RATE" && (
        <Col xs={24} md={12}>
          <Form.Item
            name="flatRate"
            label={t("settlements.flatRate", "Flat Rate")}
            rules={[{ required: true, message: t("settlements.rateRequired", "Rate is required") }]}
          >
            <InputNumber
              min={0}
              step={1}
              precision={2}
              style={{ width: "100%" }}
            />
          </Form.Item>
        </Col>
      )}
    </Row>
  );
};

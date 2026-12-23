import { Col, DatePicker, Form, Row, Select } from "antd";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";

import type { DriverPayPolicyView } from "@/types/drivers/driverPayPolicy.dto";

interface PayPolicyPeriodFieldsProps {
  isNewVersionMode: boolean;
  previousPolicy: DriverPayPolicyView | null | undefined;
}

/** Tiền tệ và thời gian hiệu lực. */
export const PayPolicyPeriodFields = ({
  isNewVersionMode,
  previousPolicy,
}: PayPolicyPeriodFieldsProps) => {
  const { t } = useTranslation();

  return (
    <Row gutter={16}>
      <Col xs={24} md={8}>
        <Form.Item
          name="currency"
          label={t("settlements.currency", "Currency")}
          rules={[
            { required: true, message: t("settlements.currencyRequired", "Currency is required") },
            { pattern: /^[A-Z]{3}$/, message: t("settlements.currencyPattern", "3 uppercase letters (e.g. VND, USD)") },
          ]}
        >
          <Select
            options={[
              { value: "VND", label: "VND (Vietnamese Dong)" },
              { value: "USD", label: "USD (US Dollar)" },
            ]}
          />
        </Form.Item>
      </Col>
      <Col xs={24} md={8}>
        <Form.Item
          name="effectiveFrom"
          label={t("settlements.effectiveFrom", "Effective From")}
          rules={[
            { required: true, message: t("settlements.effectiveFromRequired", "Effective from date is required") },
            () => ({
              validator(_, value) {
                if (isNewVersionMode && previousPolicy && value) {
                  const prevDate = dayjs(previousPolicy.effectiveFrom);
                  const selectedDate = dayjs(value);
                  if (!selectedDate.isAfter(prevDate, "day")) {
                    return Promise.reject(
                      new Error(
                        t(
                          "settlements.effectiveFromAfterPrevious",
                          `Effective from must be strictly after previous version effective date (${previousPolicy.effectiveFrom})`
                        )
                      )
                    );
                  }
                }
                return Promise.resolve();
              },
            }),
          ]}
        >
          <DatePicker
            format="YYYY-MM-DD"
            style={{ width: "100%" }}
            disabledDate={(current) => {
              if (isNewVersionMode && previousPolicy) {
                return current && current.isBefore(dayjs(previousPolicy.effectiveFrom).add(1, "day"), "day");
              }
              return false;
            }}
          />
        </Form.Item>
      </Col>
      <Col xs={24} md={8}>
        <Form.Item
          name="effectiveTo"
          label={t("settlements.effectiveTo", "Effective To (Optional)")}
          dependencies={["effectiveFrom"]}
          rules={[
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value) return Promise.resolve();
                const fromDate = getFieldValue("effectiveFrom");
                if (fromDate && dayjs(value).isBefore(dayjs(fromDate), "day")) {
                  return Promise.reject(
                    new Error(t("settlements.effectiveToAfterFrom", "Effective to must not precede effective from"))
                  );
                }
                return Promise.resolve();
              },
            }),
          ]}
        >
          <DatePicker format="YYYY-MM-DD" style={{ width: "100%" }} />
        </Form.Item>
      </Col>
    </Row>
  );
};

import { Col, DatePicker, Form, Row } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useTranslation } from "react-i18next";

import type { DriverPayPolicyFormValues } from "@/types/drivers/driverPayPolicy.dto";
import { DATE_DISPLAY_FORMAT, localDateFieldProps } from "@/utils/forms/dateField";

interface PayPolicyPeriodFieldsProps {
  /** Ngày bắt đầu của phiên bản trước; phiên bản mới phải bắt đầu sau ngày này. */
  previousFrom?: string;
}

const isUpTo = (current: Dayjs, day: string) => !current.isAfter(dayjs(day), "day");
const isBefore = (current: Dayjs, day: string) => current.isBefore(dayjs(day), "day");

/** Thời gian hiệu lực. Form giữ ngày dạng `YYYY-MM-DD` nên so sánh được bằng chuỗi. */
export const PayPolicyPeriodFields = ({ previousFrom }: PayPolicyPeriodFieldsProps) => {
  const { t } = useTranslation();
  const form = Form.useFormInstance<DriverPayPolicyFormValues>();
  const effectiveFrom = Form.useWatch("effectiveFrom", form);

  return (
    <Row gutter={[24, 0]}>
      <Col xs={24} sm={12}>
        <Form.Item
          {...localDateFieldProps}
          name="effectiveFrom"
          label={t("settlements.effectiveFrom")}
          rules={[
            { required: true, message: t("settlements.effectiveFromRequired") },
            {
              validator: async (_, value?: string) => {
                if (value && previousFrom && value <= previousFrom) {
                  throw new Error(t("settlements.effectiveFromAfterPrevious"));
                }
              },
            },
          ]}
        >
          <DatePicker
            disabledDate={(current) => previousFrom !== undefined && isUpTo(current, previousFrom)}
            format={DATE_DISPLAY_FORMAT}
            style={{ width: "100%" }}
          />
        </Form.Item>
      </Col>
      <Col xs={24} sm={12}>
        <Form.Item
          {...localDateFieldProps}
          dependencies={["effectiveFrom"]}
          name="effectiveTo"
          label={t("settlements.effectiveTo")}
          rules={[
            ({ getFieldValue }) => ({
              validator: async (_, value?: string) => {
                const from = getFieldValue("effectiveFrom") as string | undefined;
                if (value && from && value < from) {
                  throw new Error(t("settlements.effectiveToAfterFrom"));
                }
              },
            }),
          ]}
        >
          <DatePicker
            disabledDate={(current) => effectiveFrom !== undefined && isBefore(current, effectiveFrom)}
            format={DATE_DISPLAY_FORMAT}
            style={{ width: "100%" }}
          />
        </Form.Item>
      </Col>
    </Row>
  );
};

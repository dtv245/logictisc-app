/** Cách trả lương, loại tiền và mức lương của tài xế. Lương theo quãng đường nhập bằng tiền trên một km. */
import { Col, Form, Row, Select, type FormInstance } from "antd";
import { useTranslation } from "react-i18next";

import { MoneyInput } from "@/components/forms/MoneyInput";
import { CURRENCY_OPTIONS } from "@/constants/currency";
import { SALARY_TYPES } from "@/utils/drivers/driverSalary";

export const SalaryFields = ({ form }: { form: FormInstance }) => {
  const { t } = useTranslation();
  const salaryType = Form.useWatch<string | undefined>("salaryType", form)?.toUpperCase();
  const currency = Form.useWatch<string | undefined>("salaryCurrency", form);
  const text = (key: string) => t(`drivers.form.${key}`);
  const unit = salaryType ? t(`drivers.salaryUnits.${salaryType}`) : undefined;

  return (
    <Row gutter={16}>
      <Col md={8} xs={24}>
        <Form.Item label={text("salaryType")} name="salaryType" rules={[{ message: text("salaryTypeRequired"), required: true }]}>
          <Select options={SALARY_TYPES.map((value) => ({ label: t(`drivers.salaryTypes.${value}`), value }))} />
        </Form.Item>
      </Col>
      <Col md={8} xs={24}>
        <Form.Item label={text("salaryAmount")} name="salaryAmount" rules={[{ message: text("salaryAmountRequired"), required: true }]}>
          <MoneyInput currency={currency} per={unit} />
        </Form.Item>
      </Col>
      <Col md={8} xs={24}>
        <Form.Item label={text("salaryCurrency")} name="salaryCurrency" rules={[{ message: text("salaryCurrencyRequired"), required: true }]}>
          <Select options={CURRENCY_OPTIONS} />
        </Form.Item>
      </Col>
    </Row>
  );
};

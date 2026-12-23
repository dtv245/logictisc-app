import { Col, DatePicker, Form, Input, Row, Select } from "antd";
import dayjs from "dayjs";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { AddressFields } from "@/components/forms/AddressFields";
import { FormFooterBar } from "@/components/forms/FormFooterBar";
import { FormSection } from "@/components/forms/FormSection";
import { MoneyInput } from "@/components/forms/MoneyInput";
import { CURRENCY_OPTIONS, DEFAULT_CURRENCY } from "@/constants/currency";
import type { EntityFormProps } from "@/types/crud/entityForm.types";
import { formatSalaryType, getDriverStatusMeta } from "@/utils/drivers/driverDetailFormatters";
import { fromDriverApi, SALARY_TYPES, salaryUnit, toDriverApi } from "@/utils/drivers/driverSalary";
import { DATE_DISPLAY_FORMAT, isoDateFieldProps } from "@/utils/forms/dateField";

const STATUS_OPTIONS = ["ACTIVE", "ON_LEAVE", "INACTIVE", "TERMINATED"].map((value) => ({
  label: getDriverStatusMeta(value).label,
  value,
}));

const SALARY_TYPE_OPTIONS = SALARY_TYPES.map((value) => ({ label: formatSalaryType(value), value }));

/**
 * DriverForm — Form tài xế dùng chung cho popup tạo mới, trang tạo và trang sửa.
 *
 * - Lương theo quãng đường nhập bằng tiền trên một km; `toDriverApi` đổi sang dặm khi gửi.
 * - Trạng thái chỉ hiện khi sửa; tài xế mới luôn ở trạng thái đang làm việc.
 */
export const DriverForm = ({
  form,
  formId,
  initialValues,
  onFinish,
  onValuesChange,
  saveButtonProps,
  disabled,
  isEdit = false,
  isModal = false,
  onCancel,
}: EntityFormProps) => {
  const { t } = useTranslation();
  const salaryType = Form.useWatch<string | undefined>("salaryType", form);
  const currency = Form.useWatch<string | undefined>("salaryCurrency", form);
  const unit = salaryUnit(salaryType);

  const formValues = useMemo(
    () => ({
      status: "ACTIVE",
      salaryType: "PER_MILE",
      salaryAmount: 0,
      salaryCurrency: DEFAULT_CURRENCY,
      ...(isEdit ? {} : { joinedDate: dayjs().startOf("day").toISOString() }),
      ...fromDriverApi(initialValues ?? {}),
    }),
    [initialValues, isEdit],
  );

  return (
    <Form
      disabled={disabled}
      form={form}
      id={formId}
      initialValues={formValues}
      layout="vertical"
      onFinish={(values: Record<string, unknown>) => onFinish?.(toDriverApi(values, initialValues))}
      onValuesChange={onValuesChange}
      scrollToFirstError
      validateTrigger="onBlur"
    >
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <FormSection title="Hồ sơ tài xế" description="Thông tin cá nhân và liên lạc của tài xế">
          <Row gutter={[24, 0]}>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Họ và tên đệm"
                name="firstName"
                rules={[{ required: true, whitespace: true, message: "Vui lòng nhập họ và tên đệm" }]}
              >
                <Input placeholder="Ví dụ: Trần Văn" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item
                label="Tên tài xế"
                name="lastName"
                rules={[{ required: true, whitespace: true, message: "Vui lòng nhập tên tài xế" }]}
              >
                <Input placeholder="Ví dụ: Bình" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item
                label="Email tài xế"
                name="email"
                rules={[
                  { required: true, whitespace: true, message: "Vui lòng nhập email" },
                  { type: "email", message: "Email không đúng định dạng" },
                ]}
              >
                <Input placeholder="Ví dụ: binh.tran@congty.vn" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item label="Số điện thoại liên hệ" name="phoneNumber">
                <Input placeholder="Ví dụ: 0909 123 456" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={isEdit ? 12 : 24}>
              <Form.Item
                {...isoDateFieldProps}
                label="Ngày bắt đầu làm việc"
                name="joinedDate"
                rules={[{ required: true, message: "Vui lòng chọn ngày bắt đầu" }]}
              >
                <DatePicker
                  format={DATE_DISPLAY_FORMAT}
                  placeholder="Chọn ngày bắt đầu"
                  style={{ width: "100%" }}
                />
              </Form.Item>
            </Col>

            {isEdit ? (
              <Col xs={24} sm={12}>
                <Form.Item
                  label="Trạng thái làm việc"
                  name="status"
                  rules={[{ required: true, message: "Vui lòng chọn trạng thái" }]}
                >
                  <Select options={STATUS_OPTIONS} placeholder="Chọn trạng thái" />
                </Form.Item>
              </Col>
            ) : (
              <Form.Item hidden name="status">
                <Input />
              </Form.Item>
            )}
          </Row>
        </FormSection>

        <FormSection
          title="Chế độ lương"
          description="Mức lương ghi trong hồ sơ; tiền trả theo chuyến do chính sách trả lương quyết định"
        >
          <Row gutter={[24, 0]}>
            <Col xs={24} sm={8}>
              <Form.Item
                label="Hình thức tính lương"
                name="salaryType"
                rules={[{ required: true, message: "Vui lòng chọn hình thức lương" }]}
              >
                <Select options={SALARY_TYPE_OPTIONS} placeholder="Chọn hình thức" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={8}>
              <Form.Item
                label="Loại tiền"
                name="salaryCurrency"
                rules={[{ required: true, message: "Vui lòng chọn loại tiền" }]}
              >
                <Select options={CURRENCY_OPTIONS} placeholder="Chọn loại tiền" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={8}>
              <Form.Item
                label={unit ? `Đơn giá theo ${unit}` : "Mức lương"}
                name="salaryAmount"
                rules={[{ required: true, message: "Vui lòng nhập mức lương" }]}
              >
                <MoneyInput currency={currency} per={unit} />
              </Form.Item>
            </Col>
          </Row>
        </FormSection>

        <FormSection title="Địa chỉ thường trú" description="Địa chỉ liên lạc của tài xế (không bắt buộc)">
          <AddressFields includeCoordinates={false} prefix="address" required={false} />
        </FormSection>
      </div>

      {!isModal && (
        <FormFooterBar
          onCancel={onCancel}
          saveButtonProps={saveButtonProps}
          saveText={isEdit ? t("crud.saveChanges", "Lưu thay đổi") : "Thêm tài xế"}
        />
      )}
    </Form>
  );
};

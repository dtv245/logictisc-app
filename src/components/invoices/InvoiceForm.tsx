import { Col, DatePicker, Form, Input, Row, Select } from "antd";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { EntityPicker } from "@/components/forms/EntityPicker";
import { FormFooterBar } from "@/components/forms/FormFooterBar";
import { FormSection } from "@/components/forms/FormSection";
import { MoneyInput } from "@/components/forms/MoneyInput";
import { CURRENCY_OPTIONS, DEFAULT_CURRENCY } from "@/constants/currency";
import type { EntityFormProps } from "@/types/crud/entityForm.types";
import { DATE_DISPLAY_FORMAT, isoDateFieldProps } from "@/utils/forms/dateField";
import { toInvoiceApi } from "@/utils/invoices/invoicePayload";

const INVOICE_TYPE_OPTIONS = [
  { label: "Hóa đơn khách hàng", value: "CUSTOMER" },
  { label: "Hóa đơn cước vận chuyển", value: "FREIGHT" },
  { label: "Hóa đơn thương mại", value: "COMMERCIAL" },
  { label: "Hóa đơn điều chỉnh", value: "ADJUSTMENT" },
];

const TAX_BEHAVIOR_OPTIONS = [
  { label: "Chưa gồm thuế", value: "EXCLUSIVE" },
  { label: "Đã gồm thuế", value: "INCLUSIVE" },
  { label: "Miễn thuế", value: "EXEMPT" },
];

const TOTAL_INPUT_ID = "invoice-total";

/**
 * InvoiceForm — Form hóa đơn dùng chung cho popup tạo mới, trang tạo và trang sửa.
 *
 * - Một ô chọn loại tiền cho cả ba số; tổng cộng chỉ để đọc và được cộng lại khi gửi.
 * - Không có ô trạng thái: phát hành và thu tiền là lệnh nghiệp vụ riêng (BUG-02).
 */
export const InvoiceForm = ({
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
  const currency = Form.useWatch<string | undefined>("subtotalCurrency", form);
  const subtotal = Form.useWatch<number | null | undefined>("subtotalAmount", form);
  const tax = Form.useWatch<number | null | undefined>("taxTotalAmount", form);
  const { totalAmount } = toInvoiceApi({
    subtotalAmount: subtotal,
    subtotalCurrency: currency,
    taxTotalAmount: tax,
  });

  const formValues = useMemo(
    () => ({
      type: "CUSTOMER",
      taxBehavior: "EXCLUSIVE",
      subtotalAmount: 0,
      subtotalCurrency: DEFAULT_CURRENCY,
      taxTotalAmount: 0,
      ...initialValues,
    }),
    [initialValues],
  );

  return (
    <Form
      disabled={disabled}
      form={form}
      id={formId}
      initialValues={formValues}
      layout="vertical"
      onFinish={(values: Record<string, unknown>) => onFinish?.(toInvoiceApi(values))}
      onValuesChange={onValuesChange}
      scrollToFirstError
      validateTrigger="onBlur"
    >
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <FormSection
          title="Thông tin hóa đơn"
          description="Loại hóa đơn, hạn thanh toán, khách hàng và đơn hàng gắn kèm"
        >
          <Row gutter={[24, 0]}>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Loại hóa đơn"
                name="type"
                rules={[{ required: true, message: "Vui lòng chọn loại hóa đơn" }]}
              >
                <Select options={INVOICE_TYPE_OPTIONS} placeholder="Chọn loại hóa đơn" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item {...isoDateFieldProps} label="Hạn thanh toán" name="dueDate">
                <DatePicker
                  format={DATE_DISPLAY_FORMAT}
                  placeholder="Chọn ngày đến hạn"
                  style={{ width: "100%" }}
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item label="Khách hàng" name="customerId">
                <EntityPicker
                  labelFormat={(customer) => String(customer.name || customer.id || "")}
                  placeholder="Tìm và chọn khách hàng (tùy chọn)"
                  resource="customers"
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item label="Đơn hàng liên kết" name="loadId">
                <EntityPicker
                  infiniteScroll
                  labelFormat={(load) =>
                    load.name ? `Đơn #${load.number ?? ""} ${load.name}` : String(load.id ?? "")
                  }
                  placeholder="Tìm và chọn đơn hàng (tùy chọn)"
                  resource="loads"
                />
              </Form.Item>
            </Col>
          </Row>
        </FormSection>

        <FormSection
          title="Giá trị hóa đơn"
          description="Nhập tiền trước thuế và tiền thuế; tổng cộng tự tính"
        >
          <Row gutter={[24, 0]}>
            <Col xs={24} sm={12}>
              <Form.Item
                label="Loại tiền"
                name="subtotalCurrency"
                rules={[{ required: true, message: "Vui lòng chọn loại tiền" }]}
              >
                <Select options={CURRENCY_OPTIONS} placeholder="Chọn loại tiền" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item label="Chế độ tính thuế" name="taxBehavior">
                <Select allowClear options={TAX_BEHAVIOR_OPTIONS} placeholder="Chọn chế độ thuế" />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item
                label="Tiền trước thuế"
                name="subtotalAmount"
                rules={[{ required: true, message: "Vui lòng nhập tiền trước thuế" }]}
              >
                <MoneyInput currency={currency} />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12}>
              <Form.Item
                label="Tiền thuế"
                name="taxTotalAmount"
                rules={[{ required: true, message: "Vui lòng nhập tiền thuế" }]}
              >
                <MoneyInput currency={currency} />
              </Form.Item>
            </Col>

            <Col span={24}>
              <Form.Item htmlFor={TOTAL_INPUT_ID} label="Tổng cộng">
                <MoneyInput currency={currency} id={TOTAL_INPUT_ID} readOnly value={totalAmount} variant="filled" />
              </Form.Item>
            </Col>

            <Col span={24}>
              <Form.Item label="Ghi chú hóa đơn" name="notes">
                <Input.TextArea
                  placeholder="Điều khoản thanh toán, số hợp đồng, lưu ý xuất hóa đơn..."
                  rows={3}
                />
              </Form.Item>
            </Col>
          </Row>
        </FormSection>
      </div>

      {!isModal && (
        <FormFooterBar
          onCancel={onCancel}
          saveButtonProps={saveButtonProps}
          saveText={isEdit ? t("crud.saveChanges", "Lưu thay đổi") : "Tạo hóa đơn"}
        />
      )}
    </Form>
  );
};

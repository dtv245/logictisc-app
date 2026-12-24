import { Col, Collapse, Form, Input, Row, Segmented, Select, Switch } from "antd";
import { useTranslation } from "react-i18next";

import { AddressFields } from "@/components/forms/AddressFields";
import { FormFooterBar } from "@/components/forms/FormFooterBar";
import { FormSection } from "@/components/forms/FormSection";
import { NumberInput } from "@/components/forms/NumberInput";
import { CURRENCY_OPTIONS, DEFAULT_CURRENCY } from "@/constants/currency";
import { CUSTOMER_STATUS_OPTIONS } from "@/constants/customerStatus";
import type { EntityFormProps } from "@/types/crud/entityForm.types";

export interface CustomerFormProps extends EntityFormProps {
  addressExpanded?: boolean;
  onAddressExpandedChange?: (expanded: boolean) => void;
}

const toCustomerCode = (value: unknown) =>
  typeof value === "string" ? value.toUpperCase().replace(/\s+/g, "") : value;

/**
 * CustomerForm — Form khách hàng dùng chung cho popup tạo mới, trang tạo và trang sửa.
 *
 * - Trạng thái chỉ hiện khi sửa; khách hàng mới luôn đang hoạt động.
 * - Địa chỉ và ghi chú là phần tùy chọn nên được thu gọn.
 */
export const CustomerForm = ({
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
  addressExpanded,
  onAddressExpandedChange,
}: CustomerFormProps) => {
  const { t } = useTranslation();
  const defaultValues = {
    status: "ACTIVE",
    isVatExempt: false,
    ...(isEdit ? {} : { defaultCurrency: DEFAULT_CURRENCY }),
    ...initialValues,
  };

  return (
    <Form
      disabled={disabled}
      form={form}
      id={formId}
      layout="vertical"
      validateTrigger="onBlur"
      scrollToFirstError
      initialValues={defaultValues}
      onFinish={onFinish}
      onValuesChange={onValuesChange}
    >
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <FormSection
          title="Thông tin doanh nghiệp"
          description="Tên, mã và mã số thuế của khách hàng"
        >
          <Row gutter={[24, 0]}>
            <Col xs={24} md={isEdit ? 12 : 24}>
              <Form.Item
                label="Tên khách hàng / Doanh nghiệp"
                name="name"
                rules={[{ required: true, whitespace: true, message: "Vui lòng nhập tên khách hàng" }]}
              >
                <Input placeholder="Ví dụ: Công ty TNHH Tiếp vận Toàn Cầu" />
              </Form.Item>
            </Col>

            {isEdit ? (
              <Col xs={24} md={12}>
                <Form.Item
                  label="Trạng thái hợp tác"
                  name="status"
                  rules={[{ required: true, message: "Vui lòng chọn trạng thái" }]}
                >
                  <Segmented block options={[...CUSTOMER_STATUS_OPTIONS]} />
                </Form.Item>
              </Col>
            ) : (
              <Form.Item hidden name="status">
                <Input />
              </Form.Item>
            )}

            <Col xs={24} md={12}>
              <Form.Item
                label="Mã khách hàng"
                name="code"
                normalize={toCustomerCode}
                rules={[
                  {
                    pattern: /^[A-Z0-9][A-Z0-9_-]{0,31}$/,
                    message: "Tối đa 32 ký tự gồm chữ, số, '-' hoặc '_'",
                  },
                ]}
                extra="Mã viết tắt dùng khi điều phối, không trùng với khách khác"
              >
                <Input maxLength={32} placeholder="Ví dụ: MINHPHAT" />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item label="Mã số thuế" name="taxId">
                <Input placeholder="Ví dụ: 0312345678" />
              </Form.Item>
            </Col>
          </Row>
        </FormSection>

        <FormSection title="Liên hệ" description="Nơi nhận hóa đơn và người phụ trách phía khách hàng">
          <Row gutter={[24, 0]}>
            <Col xs={24} md={12}>
              <Form.Item
                label="Email liên hệ"
                name="email"
                rules={[{ type: "email", message: "Email không đúng định dạng" }]}
              >
                <Input placeholder="Ví dụ: ketoan@congty.vn" />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item label="Số điện thoại" name="phone">
                <Input placeholder="Ví dụ: 028 3822 1234" />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item label="Người liên hệ" name="contactName" rules={[{ max: 200, message: "Tối đa 200 ký tự" }]}>
                <Input placeholder="Ví dụ: Nguyễn Văn A (Kế toán)" />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                label="Số điện thoại người liên hệ"
                name="contactPhone"
                rules={[{ max: 50, message: "Tối đa 50 ký tự" }]}
              >
                <Input placeholder="Ví dụ: 0901 234 567" />
              </Form.Item>
            </Col>
          </Row>
        </FormSection>

        <FormSection title="Thanh toán" description="Điều khoản dùng khi lập hóa đơn cho khách hàng">
          <Row gutter={[24, 0]}>
            <Col xs={24} md={12}>
              <Form.Item
                label="Thời hạn thanh toán"
                name="paymentTermsDays"
                rules={[{ type: "number", min: 0, message: "Số ngày thanh toán không được âm" }]}
                extra="Số ngày được nợ kể từ ngày phát hành hóa đơn"
              >
                <NumberInput min={0} placeholder="Ví dụ: 30" precision={0} unit="ngày" />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item label="Tiền tệ mặc định" name="defaultCurrency">
                <Select options={CURRENCY_OPTIONS} placeholder="Chọn tiền tệ" />
              </Form.Item>
            </Col>

            <Col span={24}>
              <Form.Item
                label="Miễn thuế VAT"
                name="isVatExempt"
                valuePropName="checked"
                extra="Bật nếu khách hàng thuộc đối tượng được miễn thuế"
              >
                <Switch checkedChildren="Có" unCheckedChildren="Không" />
              </Form.Item>
            </Col>
          </Row>
        </FormSection>

        <FormSection title="Địa chỉ & ghi chú" description="Địa chỉ trụ sở và lưu ý hợp đồng (tùy chọn)">
          <Collapse
            ghost
            {...(addressExpanded !== undefined
              ? {
                  activeKey: addressExpanded ? ["address"] : [],
                  onChange: (keys) => onAddressExpandedChange?.(keys.includes("address")),
                }
              : {})}
            items={[
              {
                key: "address",
                forceRender: true,
                label: "Nhập địa chỉ trụ sở và ghi chú",
                children: (
                  <>
                    <AddressFields prefix="address" includeCoordinates={false} required={false} />
                    <Form.Item label="Ghi chú" name="notes">
                      <Input.TextArea rows={3} placeholder="Điều khoản thanh toán, người nhận hóa đơn…" />
                    </Form.Item>
                  </>
                ),
              },
            ]}
          />
        </FormSection>
      </div>

      {!isModal && (
        <FormFooterBar
          onCancel={onCancel}
          saveButtonProps={saveButtonProps}
          saveText={isEdit ? t("crud.saveChanges", "Lưu thay đổi") : "Tạo khách hàng"}
        />
      )}
    </Form>
  );
};

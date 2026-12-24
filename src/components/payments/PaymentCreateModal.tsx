import type { BaseRecord } from "@refinedev/core";
import {
  Col,
  Collapse,
  DatePicker,
  Form,
  Input,
  Row,
  Select,
} from "antd";
import Decimal from "decimal.js";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { EntityPicker } from "@/components/forms/EntityPicker";
import { MoneyInput } from "@/components/forms/MoneyInput";
import { CURRENCY_OPTIONS, DEFAULT_CURRENCY } from "@/constants/currency";
import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { buildResourceMutation } from "@/lib/crud/resourceMutation";
import { AddressFields } from "@/components/forms/AddressFields";
import { FormSection } from "@/components/forms/FormSection";
import { useResourceCreateModal } from "@/hooks/resources/useResourceCreateModal";
import type { CreatePaymentRequest, PaymentView } from "@/types/handoff.generated";
import { toWireDecimal } from "@/utils/decimal";
import { DATE_TIME_DISPLAY_FORMAT, isoDateFieldProps } from "@/utils/forms/dateField";

export interface PaymentCreateModalProps {
  trigger: (show: () => void) => ReactNode;
  /** Callback nhận đúng đối tượng PaymentView trả về từ POST /api/payments */
  onCreated?: (payment: PaymentView) => void;
}

/**
 * PaymentCreateModal — Popup tạo mới Thanh toán (Payment) theo hợp đồng Swagger:
 * - Request: CreatePaymentRequest (idempotencyKey*, invoiceId*, amountAmount*, amountCurrency*, status* ["PENDING"], billingAddressLine1*, billingAddressCity*, billingAddressState*, billingAddressZipCode*, billingAddressCountry*, billingAddressLine2, description, referenceNumber, recordedAt, stripePaymentIntentId, stripePaymentMethodId)
 * - Response: ApiResponsePaymentView -> PaymentView (kèm invoiceNumber)
 */
export const PaymentCreateModal = ({ trigger, onCreated }: PaymentCreateModalProps) => {
  const { t } = useTranslation();
  const resourceLabel = t("resources.payments", { defaultValue: "Thanh toán" });
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    globalThis.crypto.randomUUID(),
  );

  const { form, formProps, formLoading, formId, show, frameProps } = useResourceCreateModal<PaymentView & BaseRecord>({
    resource: "payments",
    resourceLabel,
    onCreated,
    onSuccess: () => {
      setIdempotencyKey(globalThis.crypto.randomUUID());
    },
    onShow: () => {
      setIdempotencyKey(globalThis.crypto.randomUUID());
    },
  });

  const currency = Form.useWatch("amountCurrency", form) as string | undefined;

  const initialValues = {
    status: "PENDING",
    amountCurrency: DEFAULT_CURRENCY,
    billingAddressCountry: "Việt Nam",
  };

  return (
    <>
      {trigger(show)}
      <ResourceModalFrame
        {...frameProps}
        cancelText={t("actions.cancel", "Hủy")}
        formId={formId}
        okText="Ghi nhận thanh toán"
        subtitle={t("crud.createSubtitle", {
          resource: resourceLabel,
          defaultValue: "Ghi nhận giao dịch thanh toán gắn với hóa đơn và địa chỉ thanh toán chuẩn.",
        })}
        title={t("crud.createTitle", { resource: resourceLabel })}
        width={760}
      >
        <Form
          {...formProps}
          disabled={formLoading}
          form={form}
          id={formId}
          initialValues={initialValues}
          layout="vertical"
          onFinish={async (values) => {
            try {
              const rawAmount = values.amountAmount as string | number;
              const wireAmount = toWireDecimal(rawAmount);

              const sanitized: Record<string, unknown> = {
                ...values,
                amountAmount: wireAmount,
                status: String(values.status || "PENDING"),
                idempotencyKey,
              };

              const payload: CreatePaymentRequest = buildResourceMutation(
                "payments",
                sanitized,
              ) as unknown as CreatePaymentRequest;
              await formProps.onFinish?.(payload as unknown as Record<string, unknown>);
            } catch {
              // Đã được xử lý bởi onMutationError và errorNotification của Refine
            }
          }}
          scrollToFirstError
          validateTrigger="onBlur"
        >
          <FormSection
            title="Thông tin giao dịch thanh toán"
            description="Hóa đơn đối chiếu, số tiền thanh toán và mã tham chiếu chứng từ"
          >
            <Row gutter={[24, 0]}>
              <Col span={24}>
                <Form.Item
                  label="Hóa đơn thanh toán"
                  name="invoiceId"
                  rules={[{ required: true, message: "Vui lòng chọn hóa đơn cần thanh toán" }]}
                >
                  <EntityPicker
                    labelFormat={(r) =>
                      r.number ? `Hóa đơn #${r.number}` : String(r.id ?? "")
                    }
                    placeholder="Tìm và chọn hóa đơn"
                    required
                    resource="invoices"
                  />
                </Form.Item>
              </Col>

              <Form.Item hidden name="status">
                <Input />
              </Form.Item>

              <Col xs={24} sm={8}>
                <Form.Item
                  label="Số tiền thanh toán"
                  name="amountAmount"
                  rules={[
                    { required: true, message: "Vui lòng nhập số tiền thanh toán" },
                    {
                      validator: async (_, val) => {
                        if (val === undefined || val === null || val === "") return;
                        try {
                          const dec = new Decimal(String(val));
                          if (!dec.isFinite() || dec.lte(0)) {
                            throw new Error("Số tiền thanh toán phải lớn hơn 0");
                          }
                        } catch {
                          throw new Error("Số tiền thanh toán phải lớn hơn 0");
                        }
                      },
                    },
                  ]}
                >
                  <MoneyInput currency={currency} placeholder="Ví dụ: 2.160.000" stringMode />
                </Form.Item>
              </Col>

              <Col xs={24} sm={8}>
                <Form.Item
                  label="Tiền tệ"
                  name="amountCurrency"
                  rules={[{ required: true, message: "Vui lòng chọn đơn vị tiền tệ" }]}
                >
                  <Select options={CURRENCY_OPTIONS} placeholder="Tiền tệ" />
                </Form.Item>
              </Col>

              <Col xs={24} sm={8}>
                <Form.Item label="Số tham chiếu" name="referenceNumber">
                  <Input placeholder="Mã giao dịch ngân hàng / séc" />
                </Form.Item>
              </Col>

              <Col span={24}>
                <Form.Item label="Nội dung / Diễn giải thanh toán" name="description">
                  <Input.TextArea
                    placeholder="Ghi chú nội dung thanh toán cho hóa đơn..."
                    rows={2}
                  />
                </Form.Item>
              </Col>
            </Row>
          </FormSection>

          <FormSection
            title="Địa chỉ thanh toán"
            description="Địa chỉ xuất chứng từ thanh toán bắt buộc theo hợp đồng tài chính"
          >
            <AddressFields
              includeCoordinates={false}
              prefix="billingAddress"
              required={true}
            />
          </FormSection>

          <FormSection
            title="Cổng thanh toán và thời điểm ghi nhận"
            description="Bỏ trống nếu khách trả qua ngân hàng hoặc tiền mặt"
          >
            <Collapse
              ghost
              items={[
                {
                  key: "gateway",
                  forceRender: true,
                  label: "Thời điểm ghi nhận và mã giao dịch Stripe",
                  children: (
                    <Row gutter={[24, 0]}>
                      <Col xs={24} sm={8}>
                        <Form.Item label="Thời điểm ghi nhận" name="recordedAt" {...isoDateFieldProps}>
                          <DatePicker
                            format={DATE_TIME_DISPLAY_FORMAT}
                            placeholder="Chọn ngày & giờ"
                            showTime={{ format: "HH:mm" }}
                            style={{ width: "100%" }}
                          />
                        </Form.Item>
                      </Col>

                      <Col xs={24} sm={8}>
                        <Form.Item label="Mã giao dịch Stripe" name="stripePaymentIntentId">
                          <Input placeholder="pi_..." />
                        </Form.Item>
                      </Col>

                      <Col xs={24} sm={8}>
                        <Form.Item label="Mã phương thức Stripe" name="stripePaymentMethodId">
                          <Input placeholder="pm_..." />
                        </Form.Item>
                      </Col>
                    </Row>
                  ),
                },
              ]}
            />
          </FormSection>
        </Form>
      </ResourceModalFrame>
    </>
  );
};

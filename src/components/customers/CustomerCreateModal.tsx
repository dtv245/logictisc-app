import type { BaseRecord } from "@refinedev/core";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/resources/ResourceModalFrame";
import { buildResourceMutation } from "@/components/resources/resourceMutation";
import { CustomerForm } from "@/components/customers/CustomerForm";
import { useResourceCreateModal } from "@/hooks/resources/useResourceCreateModal";
import type { CreateCustomerRequest, CustomerView } from "@/types/handoff.generated";

const ADDRESS_SECTION_FIELDS = new Set([
  "addressLine1",
  "addressLine2",
  "addressCity",
  "addressState",
  "addressZipCode",
  "addressCountry",
  "notes",
]);

export interface CustomerCreateModalProps {
  trigger: (show: () => void) => ReactNode;
  /** Callback nhận đúng đối tượng CustomerView trả về từ POST /api/customers */
  onCreated?: (customer: CustomerView) => void;
}

/**
 * CustomerCreateModal — Popup tạo mới Khách hàng theo hợp đồng Swagger:
 * - Request: CreateCustomerRequest (name*, status*, isVatExempt*, email, phone, taxId, notes, addressLine1..Country)
 * - Response: ApiResponseCustomerView -> CustomerView
 */
export const CustomerCreateModal = ({ trigger, onCreated }: CustomerCreateModalProps) => {
  const { t } = useTranslation();
  const resourceLabel = t("resources.customers", { defaultValue: "Khách hàng" });
  const [addressExpanded, setAddressExpanded] = useState(false);

  const { form, formProps, formId, show, frameProps } = useResourceCreateModal<CustomerView & BaseRecord>({
    resource: "customers",
    resourceLabel,
    onCreated,
    onError: (error) => {
      const backendErrors = error.errors ?? {};
      if (Object.keys(backendErrors).some((field) => ADDRESS_SECTION_FIELDS.has(field))) {
        setAddressExpanded(true);
      }
    },
    onShow: () => {
      setAddressExpanded(false);
    },
  });

  return (
    <>
      {trigger(show)}
      <ResourceModalFrame
        {...frameProps}
        cancelText={t("actions.cancel", "Hủy")}
        formId={formId}
        okText={t("actions.create", "Thêm khách hàng")}
        subtitle={t("crud.createSubtitle", {
          resource: resourceLabel,
          defaultValue: "Điền thông tin đối tác khách hàng để thêm mới vào hệ thống.",
        })}
        title={t("crud.createTitle", { resource: resourceLabel })}
        width={680}
      >
        <CustomerForm
          addressExpanded={addressExpanded}
          form={form}
          formId={formId}
          isModal={true}
          onAddressExpandedChange={setAddressExpanded}
          onFinish={async (values) => {
            try {
              const payload: CreateCustomerRequest = buildResourceMutation(
                "customers",
                values,
              ) as unknown as CreateCustomerRequest;
              await formProps.onFinish?.(payload as unknown as Record<string, unknown>);
            } catch {
              // Đã được xử lý bởi onMutationError và errorNotification của Refine
            }
          }}
        />
      </ResourceModalFrame>
    </>
  );
};

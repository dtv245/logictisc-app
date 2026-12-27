import type { BaseRecord } from "@refinedev/core";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { CustomerForm } from "@/components/customers/CustomerForm";
import { useResourceCreateModal } from "@/hooks/resources/useResourceCreateModal";
import type { CustomerView } from "@/types/handoff.generated";
import { customerFieldErrors } from "@/utils/customers/customerDisplay";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";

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
  const resourceLabel = t("resources.customers");
  const [addressExpanded, setAddressExpanded] = useState(false);

  const { form, formProps, formId, show, submit, frameProps } = useResourceCreateModal<CustomerView & BaseRecord>({
    resource: "customers",
    resourceLabel,
    onCreated,
    isShownInForm: (error) => Object.keys(customerFieldErrors(error, t)).length > 0,
    onError: (error, form) => {
      applyBackendFieldErrors(form, customerFieldErrors(error, t));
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
        formId={formId}
        okText={t("customers.create")}
        title={t("customers.create")}
        width={860}
      >
        <CustomerForm
          addressExpanded={addressExpanded}
          form={form}
          formId={formId}
          isModal
          onAddressExpandedChange={setAddressExpanded}
          onFinish={submit}
          onValuesChange={formProps.onValuesChange}
        />
      </ResourceModalFrame>
    </>
  );
};

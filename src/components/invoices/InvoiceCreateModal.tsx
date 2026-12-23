import type { BaseRecord } from "@refinedev/core";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { InvoiceForm } from "@/components/invoices/InvoiceForm";
import { useResourceCreateModal } from "@/hooks/resources/useResourceCreateModal";
import type { InvoiceView } from "@/types/handoff.generated";
import { NEW_INVOICE_STATUS } from "@/utils/invoices/invoicePayload";

export interface InvoiceCreateModalProps {
  trigger: (show: () => void) => ReactNode;
  /** Callback nhận đúng đối tượng InvoiceView trả về từ POST /api/invoices */
  onCreated?: (invoice: InvoiceView) => void;
}

/** InvoiceCreateModal — Popup tạo hóa đơn nháp; các ô nhập nằm ở `InvoiceForm`. */
export const InvoiceCreateModal = ({ trigger, onCreated }: InvoiceCreateModalProps) => {
  const { t } = useTranslation();
  const resourceLabel = t("resources.invoices", { defaultValue: "Hóa đơn" });

  const { form, formProps, formLoading, formId, show, submit, frameProps } = useResourceCreateModal<InvoiceView & BaseRecord>({
    resource: "invoices",
    resourceLabel,
    onCreated,
  });

  return (
    <>
      {trigger(show)}
      <ResourceModalFrame
        {...frameProps}
        cancelText={t("actions.cancel", "Hủy")}
        formId={formId}
        okText={t("actions.create", "Tạo hóa đơn")}
        subtitle={t("crud.createSubtitle", {
          resource: resourceLabel,
          defaultValue: "Tạo hóa đơn nháp cho khách hàng và đơn hàng.",
        })}
        title={t("crud.createTitle", { resource: resourceLabel })}
        width={760}
      >
        <InvoiceForm
          disabled={formLoading}
          form={form}
          formId={formId}
          isModal
          onFinish={(values) => submit({ ...values, status: NEW_INVOICE_STATUS })}
          onValuesChange={formProps.onValuesChange}
        />
      </ResourceModalFrame>
    </>
  );
};

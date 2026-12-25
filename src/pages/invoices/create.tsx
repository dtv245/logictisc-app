/** InvoiceCreate — Trang tạo hóa đơn nháp, dùng chung `InvoiceForm` với popup. */
import { Create, useForm } from "@refinedev/antd";
import type { BaseRecord } from "@refinedev/core";
import { useNavigate } from "react-router-dom";

import { InvoiceForm } from "@/components/invoices/InvoiceForm";
import { routes } from "@/constants/routes";
import { buildResourceMutation } from "@/lib/crud/resourceMutation";
import type { ApiError } from "@/types/api.types";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { NEW_INVOICE_STATUS } from "@/utils/invoices/invoicePayload";

export const InvoiceCreate = () => {
  const navigate = useNavigate();
  const { form, formProps, saveButtonProps } = useForm<BaseRecord, ApiError, Record<string, unknown>>({
    action: "create",
    redirect: "list",
    resource: "invoices",
    onMutationError: (error) => {
      applyBackendFieldErrors(form, error.errors ?? {});
    },
  });

  return (
    <Create
      breadcrumb={false}
      footerButtons={() => null}
      saveButtonProps={saveButtonProps}
      title="Tạo hóa đơn"
    >
      <InvoiceForm
        form={form}
        onCancel={() => navigate(routes.resources.invoices.list)}
        onFinish={(values) =>
          void formProps.onFinish?.(buildResourceMutation("invoices", { ...values, status: NEW_INVOICE_STATUS }))
        }
        onValuesChange={formProps.onValuesChange}
        saveButtonProps={saveButtonProps}
      />
    </Create>
  );
};

/** InvoiceCreate — Trang tạo hóa đơn nháp, dùng chung `InvoiceForm` với popup. */
import { Create, useForm } from "@refinedev/antd";
import type { BaseRecord } from "@refinedev/core";
import { useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { InvoiceForm } from "@/components/invoices/InvoiceForm";
import { routes } from "@/constants/routes";
import { buildResourceMutation } from "@/lib/crud/resourceMutation";
import type { ApiError } from "@/types/api.types";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { NEW_INVOICE_STATUS } from "@/utils/invoices/invoicePayload";

export const InvoiceCreate = () => {
  const navigate = useNavigate();
  // Mở từ trang của một khách thì chọn sẵn khách đó.
  const customerId = useSearchParams()[0].get("customerId") ?? undefined;
  const initialValues = useMemo(() => (customerId ? { customerId } : undefined), [customerId]);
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
        initialValues={initialValues}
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

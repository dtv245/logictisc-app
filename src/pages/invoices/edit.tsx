/** InvoiceEdit — Trang sửa hóa đơn nháp, dùng chung `InvoiceForm` với popup tạo mới. */
import { Edit, useForm } from "@refinedev/antd";
import type { BaseRecord } from "@refinedev/core";
import { Alert, Button } from "antd";
import { Link, useNavigate } from "react-router-dom";

import { InvoiceForm } from "@/components/invoices/InvoiceForm";
import { routes } from "@/constants/routes";
import { useResourceEditContract } from "@/hooks/resources/useResourceEditContract";
import type { ApiError } from "@/types/api.types";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { isLegacyDraftInvoice } from "@/utils/invoices/invoiceMutability";

const TITLE = "Chỉnh sửa hóa đơn";

export const InvoiceEdit = () => {
  const navigate = useNavigate();
  const { form, formProps, saveButtonProps, queryResult } = useForm<BaseRecord, ApiError, Record<string, unknown>>({
    action: "edit",
    redirect: "show",
    resource: "invoices",
    onMutationError: (error) => {
      applyBackendFieldErrors(form, error.errors ?? {});
      contract.reportError(error);
    },
  });
  const invoice = queryResult?.data?.data as Record<string, unknown> | undefined;
  const contract = useResourceEditContract("invoices", form, invoice);

  // Backend chỉ cho sửa hóa đơn nháp tạo tay; URL sửa vẫn mở được trực tiếp nên chặn ngay ở đây.
  if (invoice && !isLegacyDraftInvoice(invoice)) {
    const showPath = routes.resources.invoices.show.replace(":id", encodeURIComponent(String(invoice.id ?? "")));
    return (
      <Edit breadcrumb={false} footerButtons={() => null} saveButtonProps={{ hidden: true }} title={TITLE}>
        <Alert
          action={<Link to={showPath}><Button size="small">Xem hóa đơn</Button></Link>}
          description="Chỉ hóa đơn nháp tạo tay mới sửa trực tiếp. Hóa đơn đã phát hành hoặc lập từ bảng giá phải điều chỉnh bằng nghiệp vụ xuất hóa đơn."
          message="Hóa đơn này không sửa trực tiếp được"
          showIcon
          type="warning"
        />
      </Edit>
    );
  }

  return (
    <Edit
      breadcrumb={false}
      footerButtons={() => null}
      isLoading={queryResult?.isLoading}
      saveButtonProps={saveButtonProps}
      title={TITLE}
    >
      {contract.feedback}
      <InvoiceForm
        form={form}
        initialValues={invoice}
        isEdit
        onCancel={() => navigate(routes.resources.invoices.list)}
        onFinish={(values) => void formProps.onFinish?.(contract.prepare(values))}
        onValuesChange={(changed, values) => {
          contract.onValuesChange(changed, values);
          formProps.onValuesChange?.(changed, values);
        }}
        saveButtonProps={saveButtonProps}
      />
    </Edit>
  );
};

/** DriverEdit — Trang sửa hồ sơ tài xế, dùng chung `DriverForm` với popup tạo mới. */
import { Edit, useForm } from "@refinedev/antd";
import type { BaseRecord } from "@refinedev/core";
import { useNavigate } from "react-router-dom";

import { DriverForm } from "@/components/drivers/DriverForm";
import { routes } from "@/constants/routes";
import { useResourceEditContract } from "@/hooks/resources/useResourceEditContract";
import type { ApiError } from "@/types/api.types";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";

const DriverEdit = () => {
  const navigate = useNavigate();
  const { form, formProps, saveButtonProps, queryResult } = useForm<BaseRecord, ApiError, Record<string, unknown>>({
    action: "edit",
    redirect: "show",
    resource: "drivers",
    onMutationError: (error) => {
      applyBackendFieldErrors(form, error.errors ?? {});
      contract.reportError(error);
    },
  });
  const driver = queryResult?.data?.data as Record<string, unknown> | undefined;
  const contract = useResourceEditContract("drivers", form, driver);

  return (
    <Edit
      breadcrumb={false}
      footerButtons={() => null}
      isLoading={queryResult?.isLoading}
      saveButtonProps={saveButtonProps}
      title="Chỉnh sửa hồ sơ tài xế"
    >
      {contract.feedback}
      <DriverForm
        form={form}
        initialValues={driver}
        isEdit
        onCancel={() => navigate(routes.resources.drivers.list)}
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

export default DriverEdit;

/** DriverCreate — Trang thêm mới tài xế, dùng chung `DriverForm` với popup. */
import { Create, useForm } from "@refinedev/antd";
import type { BaseRecord } from "@refinedev/core";
import { useNavigate } from "react-router-dom";

import { DriverForm } from "@/components/drivers/DriverForm";
import { routes } from "@/constants/routes";
import { buildResourceMutation } from "@/lib/crud/resourceMutation";
import type { ApiError } from "@/types/api.types";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";

const DriverCreate = () => {
  const navigate = useNavigate();
  const { form, formProps, saveButtonProps } = useForm<BaseRecord, ApiError, Record<string, unknown>>({
    action: "create",
    redirect: "list",
    resource: "drivers",
    onMutationError: (error) => {
      applyBackendFieldErrors(form, error.errors ?? {});
    },
  });

  return (
    <Create
      breadcrumb={false}
      footerButtons={() => null}
      saveButtonProps={saveButtonProps}
      title="Thêm mới tài xế"
    >
      <DriverForm
        form={form}
        onCancel={() => navigate(routes.resources.drivers.list)}
        onFinish={(values) => void formProps.onFinish?.(buildResourceMutation("drivers", values))}
        onValuesChange={formProps.onValuesChange}
        saveButtonProps={saveButtonProps}
      />
    </Create>
  );
};

export default DriverCreate;

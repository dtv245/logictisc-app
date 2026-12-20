/**
 * LoadEdit — Màn hình chỉnh sửa đơn hàng theo bộ quy tắc UX:
 * Tự động đồng bộ dữ liệu vào form, hỗ trợ chống xung đột phiên bản (409) và footer dính đáy.
 */

import { Edit, useForm } from "@refinedev/antd";
import type { BaseRecord } from "@refinedev/core";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { applyBackendFieldErrors, hasBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import type { ApiError } from "@/types/api.types";
import { routes } from "@/constants/routes";
import { useResourceEditContract } from "@/components/resources/useResourceEditContract";
import { LoadForm } from "@/components/loads/LoadForm";
import { createApiErrorNotification } from "@/lib/apiErrorNotification";
import { fromLoadApiUnits, toLoadApiUnits } from "@/utils/loadUnits";
import { useEffect, useMemo } from "react";

export const LoadEdit = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const { form, formProps, saveButtonProps, queryResult } = useForm<
    BaseRecord,
    ApiError,
    Record<string, unknown>
  >({
    action: "edit",
    redirect: "show",
    resource: "loads",
    // Field-level errors already render under their inputs; keep the toast for
    // failures that cannot be attached to a field.
    errorNotification: (error) => {
      if (hasBackendFieldErrors(error)) return false;
      return createApiErrorNotification(error, t, {
        operation: "update",
        resourceLabel: t("resources.loads", "đơn hàng"),
      });
    },
    onMutationError: (error) => {
      applyBackendFieldErrors(form, error.errors ?? {});
      contract.reportError(error);
    },
  });

  const loadData = queryResult?.data?.data as Record<string, unknown> | undefined;
  const contract = useResourceEditContract("loads", form, loadData);
  // Form hiển thị km/kg/m³; bản ghi và payload PUT giữ dặm/lbs/ft³ của backend.
  const formValues = useMemo(() => fromLoadApiUnits(loadData), [loadData]);
  useEffect(() => {
    if (!formValues) return;
    const { distanceKm, weightKg, volumeM3 } = formValues;
    form.setFieldsValue({ distanceKm, weightKg, volumeM3 } as Record<string, unknown> as never);
  }, [form, formValues]);

  return (
    <Edit
      breadcrumb={false}
      footerButtons={() => null}
      isLoading={queryResult?.isLoading}
      saveButtonProps={saveButtonProps}
      title="Chỉnh sửa đơn hàng"
    >
      {contract.feedback}
      <LoadForm
        isEdit={true}
        form={form}
        initialValues={formValues}
        saveButtonProps={saveButtonProps}
        onCancel={() => navigate(routes.resources.loads.list)}
        onFinish={(values) =>
          formProps.onFinish?.(contract.prepare(toLoadApiUnits(values)))
        }
      />
    </Edit>
  );
};

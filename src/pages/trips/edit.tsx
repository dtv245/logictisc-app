/** Trang sửa chuyến xe, dùng chung TripForm với trang tạo và popup. */
import { Edit, useForm } from "@refinedev/antd";
import { useInvalidate, type BaseRecord } from "@refinedev/core";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { TripForm } from "@/components/trips/TripForm";
import { routes } from "@/constants/routes";
import { useResourceEditContract } from "@/hooks/crud/useResourceEditContract";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import type { ApiError } from "@/types/api.types";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { toTripFormValues, toTripUpdateValues } from "@/utils/trips/tripDisplay";

export const TripEdit = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const invalidate = useInvalidate();
  const guard = useSubmitGuard();

  const { form, formProps, saveButtonProps, queryResult } = useForm<
    BaseRecord,
    ApiError,
    Record<string, unknown>
  >({
    action: "edit",
    redirect: "show",
    resource: "trips",
    onMutationError: (error) => {
      applyBackendFieldErrors(form, error.errors ?? {});
      contract.reportError(error);
    },
    // Xe của đơn đi theo xe của chuyến.
    onMutationSuccess: () => void invalidate({ resource: "loads", invalidates: ["list", "many", "detail"] }),
  });

  const trip = queryResult?.data?.data as Record<string, unknown> | undefined;
  const formValues = useMemo(() => trip && toTripFormValues(trip), [trip]);
  const contract = useResourceEditContract("trips", form, trip, { toFormValues: toTripFormValues });

  return (
    <Edit
      breadcrumb={false}
      footerButtons={() => null}
      isLoading={queryResult?.isLoading}
      saveButtonProps={saveButtonProps}
      title={t("trips.form.editPageTitle", "Sửa chuyến xe")}
    >
      {contract.feedback}
      <TripForm
        isEdit
        form={form}
        initialValues={formValues}
        saveButtonProps={saveButtonProps}
        onCancel={() => navigate(routes.resources.trips.list)}
        onFinish={(values) =>
          void guard(() =>
            formProps.onFinish?.(contract.prepare(toTripUpdateValues(values, contract.getRecord() ?? {}))),
          ).catch(() => undefined)
        }
        onValuesChange={(changed, values) => {
          contract.onValuesChange(changed, values);
          formProps.onValuesChange?.(changed, values);
        }}
      />
    </Edit>
  );
};

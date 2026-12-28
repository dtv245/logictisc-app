/** Trang sửa chuyến xe, dùng chung TripForm với trang tạo và popup. */
import { Edit, useForm } from "@refinedev/antd";
import { useInvalidate, type BaseRecord } from "@refinedev/core";
import { Alert } from "antd";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { TripForm } from "@/components/trips/TripForm";
import { LinkButton } from "@/components/ui/LinkButton";
import { recordPath, routes } from "@/constants/routes";
import { useResourceEditContract } from "@/hooks/crud/useResourceEditContract";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useDiscardConfirm } from "@/hooks/ui/useDiscardConfirm";
import type { ApiError } from "@/types/api.types";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { allowUnsavedNavigation } from "@/utils/forms/unsavedGuardBypass";
import { getTripStatusLabel, isClosedTripStatus, toTripFormValues, toTripUpdateValues } from "@/utils/trips/tripDisplay";

export const TripEdit = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const invalidate = useInvalidate();
  const guard = useSubmitGuard();
  const discard = useDiscardConfirm(() => navigate(routes.resources.trips.list));

  const { form, formProps, saveButtonProps, queryResult } = useForm<
    BaseRecord,
    ApiError,
    Record<string, unknown>
  >({
    action: "edit",
    redirect: "show",
    resource: "trips",
    warnWhenUnsavedChanges: true,
    onMutationError: (error) => {
      applyBackendFieldErrors(form, error.errors ?? {});
      contract.reportError(error);
    },
    // Xe của đơn đi theo xe của chuyến.
    onMutationSuccess: () => {
      allowUnsavedNavigation();
      void invalidate({ resource: "loads", invalidates: ["list", "many", "detail"] });
    },
  });

  const trip = queryResult?.data?.data as Record<string, unknown> | undefined;
  const formValues = useMemo(() => trip && toTripFormValues(trip), [trip]);
  const contract = useResourceEditContract("trips", form, trip, { toFormValues: toTripFormValues });

  const lockedOf = (record: Record<string, unknown>) =>
    isClosedTripStatus(record.status as string | undefined) ? (
      <Alert
        action={
          <LinkButton size="small" to={recordPath(routes.resources.trips.show, String(record.id))}>
            {t("trips.form.lockedOpen")}
          </LinkButton>
        }
        data-testid="trip-locked-alert"
        description={t("trips.form.lockedHint")}
        message={t("trips.form.locked", { status: getTripStatusLabel(String(record.status ?? ""), t) })}
        showIcon
        type="warning"
      />
    ) : null;
  const locked = trip ? lockedOf(trip) : null;

  return (
    <Edit
      breadcrumb={false}
      footerButtons={() => null}
      isLoading={queryResult?.isLoading}
      saveButtonProps={saveButtonProps}
      title={t("trips.form.editPageTitle", "Sửa chuyến xe")}
    >
      {locked || (
        <>
          {contract.feedback}
          <TripForm
            isEdit
            form={form}
            initialValues={formValues}
            saveButtonProps={saveButtonProps}
            onCancel={discard.onCancel}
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
        </>
      )}
    </Edit>
  );
};

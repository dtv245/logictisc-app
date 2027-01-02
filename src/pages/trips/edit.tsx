/** Trang sửa chuyến xe, dùng khung EntityFormFrame (C-01) và TripForm. */
import { useForm } from "@refinedev/antd";
import { useInvalidate, type BaseRecord } from "@refinedev/core";
import { Alert, Card, Skeleton } from "antd";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

import { EntityFormFrame } from "@/components/crud/EntityFormPage";
import { TripForm } from "@/components/trips/TripForm";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { recordPath, routes } from "@/constants/routes";
import { useResourceEditContract } from "@/hooks/crud/useResourceEditContract";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useDiscardConfirm } from "@/hooks/ui/useDiscardConfirm";
import { createApiErrorNotification } from "@/lib/apiErrorNotification";
import { ApiHttpError } from "@/lib/httpError";
import type { ApiError } from "@/types/api.types";
import { applyBackendFieldErrors, hasBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { crudSuccessNotification, isVersionConflictError } from "@/utils/forms/crudNotifications";
import { allowUnsavedNavigation } from "@/utils/forms/unsavedGuardBypass";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { getTripStatusLabel, isClosedTripStatus, toTripFormValues, toTripUpdateValues } from "@/utils/trips/tripDisplay";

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
    warnWhenUnsavedChanges: true,
    errorNotification: (error) => {
      if (hasBackendFieldErrors(error) || isVersionConflictError(error)) return false;
      return createApiErrorNotification(error, t, {
        key: "update-trips",
        operation: "update",
        resourceLabel: t("notifications.resourceNames.trips"),
      });
    },
    successNotification: (data, values) =>
      crudSuccessNotification({
        action: "update",
        key: "update-trips",
        record: (data?.data as Record<string, unknown> | undefined) ?? (values as Record<string, unknown> | undefined),
        resource: "trips",
        t,
      }),
    onMutationError: (error) => {
      applyBackendFieldErrors(form, error.errors ?? {});
      if (isVersionConflictError(error)) {
        contract.reportError(error);
      }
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
  const { list, show } = routes.resources.trips;
  const detail = trip?.id ? recordPath(show, String(trip.id)) : list;
  const discard = useDiscardConfirm(() => navigate(detail));

  const error = queryResult?.error;
  if (error instanceof ApiHttpError && error.statusCode === 403) return <ForbiddenState />;
  if (error && !trip) {
    return (
      <QueryErrorState
        description={apiErrorText(error, t, t("crud.loadError"))}
        onRetry={() => void queryResult?.refetch()}
        retrying={Boolean(queryResult?.isFetching)}
      />
    );
  }

  const lockedOf = (record: Record<string, unknown>) =>
    isClosedTripStatus(record.status as string | undefined) ? (
      <Alert
        action={
          <LinkButton size="small" to={recordPath(show, String(record.id))}>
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
  const name = trip ? (trip.number ? `#${String(trip.number)}` : String(trip.name ?? "")) : "";

  return (
    <EntityFormFrame
      backTo={detail}
      record={name ? <Link key="record" to={detail}>{name}</Link> : undefined}
      resource="trips"
      title={t("trips.form.editPageTitle")}
    >
      {locked || (trip ? (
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
      ) : (
        <Card>
          <Skeleton active paragraph={{ rows: 6 }} />
        </Card>
      ))}
    </EntityFormFrame>
  );
};

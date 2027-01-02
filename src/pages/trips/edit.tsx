/** Trang / ngăn 680px sửa chuyến xe, dùng chung TripForm. */
import { useForm } from "@refinedev/antd";
import { useInvalidate, type BaseRecord } from "@refinedev/core";
import { Alert, Button, Card, Skeleton } from "antd";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { EntityFormFrame } from "@/components/crud/EntityFormPage";
import { FormDrawerFrame } from "@/components/crud/FormDrawerFrame";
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
import { readBackgroundLocation } from "@/utils/router/backgroundLocation";
import { getTripStatusLabel, isClosedTripStatus, toTripFormValues, toTripUpdateValues } from "@/utils/trips/tripDisplay";

export interface TripEditProps {
  /** Mở dạng ngăn 680px phía trên trang nền (mục 6.3). */
  inDrawer?: boolean;
}

export const TripEdit = ({ inDrawer = false }: TripEditProps = {}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const background = readBackgroundLocation(location);
  const invalidate = useInvalidate();
  const guard = useSubmitGuard();
  const { list, show } = routes.resources.trips;

  const { form, formProps, saveButtonProps, queryResult } = useForm<
    BaseRecord,
    ApiError,
    Record<string, unknown>
  >({
    action: "edit",
    redirect: inDrawer ? false : "show",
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
    onMutationSuccess: (result) => {
      allowUnsavedNavigation();
      void invalidate({ resource: "loads", invalidates: ["list", "many", "detail"] });
      if (inDrawer) {
        if (background) navigate(-1);
        else {
          const savedId = result?.data?.id;
          navigate(savedId ? recordPath(show, String(savedId)) : list);
        }
      }
    },
  });

  const trip = queryResult?.data?.data as Record<string, unknown> | undefined;
  const formValues = useMemo(() => trip && toTripFormValues(trip), [trip]);
  const contract = useResourceEditContract("trips", form, trip, { toFormValues: toTripFormValues });
  const detail = trip?.id ? recordPath(show, String(trip.id)) : list;
  const closeDrawer = () => {
    if (background) navigate(-1);
    else navigate(detail);
  };
  const discard = useDiscardConfirm(inDrawer ? closeDrawer : () => navigate(detail));

  const error = queryResult?.error;
  const errorContent = error instanceof ApiHttpError && error.statusCode === 403 ? (
    <ForbiddenState />
  ) : error && !trip ? (
    <QueryErrorState
      description={apiErrorText(error, t, t("crud.loadError"))}
      onRetry={() => void queryResult?.refetch()}
      retrying={Boolean(queryResult?.isFetching)}
    />
  ) : null;

  if (errorContent && !inDrawer) return errorContent;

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
  const editable = Boolean(trip && !locked);
  const content = errorContent ?? (locked || (trip ? (
    <>
      {contract.feedback}
      <TripForm
        isEdit
        isModal={inDrawer}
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
  )));

  if (inDrawer) {
    return (
      <FormDrawerFrame
        footer={
          <>
            <Button disabled={Boolean(saveButtonProps.disabled)} onClick={discard.onCancel}>{t("actions.cancel")}</Button>
            {editable ? (
              <Button type="primary" {...saveButtonProps}>{t("trips.form.saveAction")}</Button>
            ) : null}
          </>
        }
        onClose={discard.onCancel}
        subtitle={name || undefined}
        testId="trips-form-page"
        title={t("trips.form.editPageTitle")}
      >
        {content}
      </FormDrawerFrame>
    );
  }

  return (
    <EntityFormFrame
      backTo={detail}
      record={name ? <Link key="record" to={detail}>{name}</Link> : undefined}
      resource="trips"
      title={t("trips.form.editPageTitle")}
    >
      {content}
    </EntityFormFrame>
  );
};

/** Trang / ngăn 680px tạo mới chuyến xe (/trips/create), dùng chung TripForm. */
import { useForm } from "@refinedev/antd";
import type { BaseRecord } from "@refinedev/core";
import { Button } from "antd";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";

import { EntityFormFrame } from "@/components/crud/EntityFormPage";
import { FormDrawerFrame } from "@/components/crud/FormDrawerFrame";
import { TripForm } from "@/components/trips/TripForm";
import { recordPath, routes } from "@/constants/routes";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useTripCreateSubmit } from "@/hooks/trips/useTripCreateSubmit";
import { useDiscardConfirm } from "@/hooks/ui/useDiscardConfirm";
import { createApiErrorNotification } from "@/lib/apiErrorNotification";
import type { ApiError } from "@/types/api.types";
import type { TripView } from "@/types/handoff.generated";
import { applyBackendFieldErrors, hasBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { crudSuccessNotification } from "@/utils/forms/crudNotifications";
import { allowUnsavedNavigation } from "@/utils/forms/unsavedGuardBypass";
import { readBackgroundLocation } from "@/utils/router/backgroundLocation";

export interface TripCreateProps {
  /** Mở dạng ngăn 680px phía trên trang nền (mục 6.3). */
  inDrawer?: boolean;
}

export const TripCreate = ({ inDrawer = false }: TripCreateProps = {}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const background = readBackgroundLocation(location);
  const guard = useSubmitGuard();
  const list = routes.resources.trips.list;
  const closeDrawer = () => {
    if (background) navigate(-1);
    else navigate(list);
  };
  const discard = useDiscardConfirm(inDrawer ? closeDrawer : () => navigate(list));
  const { isAttachingLoad, preparePayload, attachPendingLoad, clearPendingLoad } =
    useTripCreateSubmit();

  const { form, formProps, formLoading, saveButtonProps } = useForm<
    TripView & BaseRecord,
    ApiError,
    Record<string, unknown>
  >({
    action: "create",
    redirect: false,
    resource: "trips",
    warnWhenUnsavedChanges: true,
    errorNotification: (error) => {
      if (hasBackendFieldErrors(error)) return false;
      return createApiErrorNotification(error, t, {
        key: "create-trips",
        operation: "create",
        resourceLabel: t("notifications.resourceNames.trips"),
      });
    },
    successNotification: (data) =>
      crudSuccessNotification({
        action: "create",
        key: "create-trips",
        record: data?.data as Record<string, unknown> | undefined,
        resource: "trips",
        t,
      }),
    onMutationSuccess: (result) => {
      allowUnsavedNavigation();
      const created = result?.data;
      const tripId = created?.id;
      if (!created || !tripId) {
        navigate(list);
        return;
      }
      void attachPendingLoad(created).finally(() => {
        navigate(recordPath(routes.resources.trips.show, tripId));
      });
    },
    onMutationError: (error) => {
      clearPendingLoad();
      applyBackendFieldErrors(form, error.errors ?? {});
    },
  });

  const isBusy = formLoading || isAttachingLoad;
  const formNode = (
    <TripForm
      disabled={isBusy}
      form={form}
      isModal={inDrawer}
      onCancel={discard.onCancel}
      onFinish={(values) =>
        void guard(async () => {
          try {
            const payload = preparePayload(values);
            await formProps.onFinish?.(payload as unknown as Record<string, unknown>);
          } catch {
            clearPendingLoad();
          }
        })
      }
      onValuesChange={formProps.onValuesChange}
      saveButtonProps={{ ...saveButtonProps, loading: isBusy }}
    />
  );

  if (inDrawer) {
    return (
      <FormDrawerFrame
        footer={
          <>
            <Button disabled={isBusy} onClick={discard.onCancel}>{t("actions.cancel")}</Button>
            <Button loading={isBusy} onClick={() => form.submit()} type="primary">
              {t("trips.form.createAction")}
            </Button>
          </>
        }
        onClose={discard.onCancel}
        testId="trips-form-page"
        title={t("trips.form.createPageTitle")}
      >
        {formNode}
      </FormDrawerFrame>
    );
  }

  return (
    <EntityFormFrame backTo={list} resource="trips" title={t("trips.form.createPageTitle")}>
      {formNode}
    </EntityFormFrame>
  );
};

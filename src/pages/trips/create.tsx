/** Trang tạo mới chuyến xe (/trips/create), dùng chung TripForm với TripCreateModal. */
import { Create, useForm } from "@refinedev/antd";
import type { BaseRecord } from "@refinedev/core";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { TripForm } from "@/components/trips/TripForm";
import { routes } from "@/constants/routes";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useTripCreateSubmit } from "@/hooks/trips/useTripCreateSubmit";
import { useDiscardConfirm } from "@/hooks/ui/useDiscardConfirm";
import { createApiErrorNotification } from "@/lib/apiErrorNotification";
import type { ApiError } from "@/types/api.types";
import type { TripView } from "@/types/handoff.generated";
import { applyBackendFieldErrors, hasBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { crudSuccessNotification } from "@/utils/forms/crudNotifications";
import { allowUnsavedNavigation } from "@/utils/forms/unsavedGuardBypass";

export const TripCreate = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const guard = useSubmitGuard();
  const discard = useDiscardConfirm(() => navigate(routes.resources.trips.list));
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
        navigate(routes.resources.trips.list);
        return;
      }
      void attachPendingLoad(created).finally(() => {
        navigate(routes.resources.trips.show.replace(":id", encodeURIComponent(tripId)));
      });
    },
    onMutationError: (error) => {
      clearPendingLoad();
      applyBackendFieldErrors(form, error.errors ?? {});
    },
  });

  const isBusy = formLoading || isAttachingLoad;

  return (
    <Create
      breadcrumb={false}
      footerButtons={() => null}
      saveButtonProps={{ ...saveButtonProps, loading: isBusy }}
      title={t("trips.form.createPageTitle", "Tạo chuyến xe mới")}
    >
      <TripForm
        disabled={isBusy}
        form={form}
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
    </Create>
  );
};

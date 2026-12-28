import type { BaseRecord } from "@refinedev/core";
import { type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { TripForm } from "@/components/trips/TripForm";
import { useResourceCreateModal } from "@/hooks/crud/useResourceCreateModal";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useTripCreateSubmit } from "@/hooks/trips/useTripCreateSubmit";
import type { TripView } from "@/types/handoff.generated";

export interface TripCreateModalProps {
  trigger: (show: () => void) => ReactNode;
  /** Callback nhận đúng đối tượng TripView trả về từ POST /api/trips */
  onCreated?: (trip: TripView) => void;
}

/**
 * TripCreateModal — Popup tạo mới Chuyến xe (Trip) dùng chung TripForm:
 * - Nhập quãng đường bằng km, tự quy đổi sang dặm khi gửi CreateTripRequest (name*, status*, totalDistance*, truckId).
 * - Tùy chọn gắn một đơn hàng (Load) ngay sau khi tạo thành công.
 */
export const TripCreateModal = ({ trigger, onCreated }: TripCreateModalProps) => {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const resourceLabel = t("resources.trips", { defaultValue: "Chuyến xe" });
  const { isAttachingLoad, preparePayload, attachPendingLoad, clearPendingLoad } =
    useTripCreateSubmit();

  const { form, formProps, formLoading, formId, show, frameProps } = useResourceCreateModal<
    TripView & BaseRecord
  >({
    resource: "trips",
    resourceLabel,
    onShow: clearPendingLoad,
    onError: clearPendingLoad,
    onCreated: (createdTrip) => {
      void attachPendingLoad(createdTrip).finally(() => {
        onCreated?.(createdTrip);
      });
    },
  });

  const isBusy = formLoading || isAttachingLoad;

  return (
    <>
      {trigger(show)}
      <ResourceModalFrame
        {...frameProps}
        cancelText={t("actions.cancel", "Hủy")}
        confirmLoading={isBusy}
        formId={formId}
        okText={t("trips.form.createAction", "Tạo chuyến xe")}
        onOk={() => {
          if (isBusy) return;
          form.submit();
        }}
        title={t("trips.form.createPageTitle", "Tạo chuyến xe mới")}
        width={680}
      >
        <TripForm
          disabled={isBusy}
          form={form}
          formId={formId}
          isModal
          onValuesChange={formProps.onValuesChange}
          onFinish={(values) =>
            void guard(async () => {
              try {
                const payload = preparePayload(values);
                await formProps.onFinish?.(payload as unknown as Record<string, unknown>);
              } catch {
                clearPendingLoad();
                // Đã được xử lý bởi onMutationError và errorNotification của Refine
              }
            })
          }
        />
      </ResourceModalFrame>
    </>
  );
};

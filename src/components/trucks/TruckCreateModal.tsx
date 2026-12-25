import type { BaseRecord } from "@refinedev/core";
import { type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { TruckForm } from "@/components/trucks/TruckForm";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { useResourceCreateModal } from "@/hooks/resources/useResourceCreateModal";
import type { TruckView } from "@/types/handoff.generated";

const ADR_DEPENDENT_FIELDS = new Set([
  "adrEquipmentAllowedClasses",
  "adrEquipmentOrangePlateNumber",
]);

export interface TruckCreateModalProps {
  trigger: (show: () => void) => ReactNode;
  /** Callback nhận đúng đối tượng TruckView trả về từ POST /api/trucks */
  onCreated?: (truck: TruckView) => void;
}

/**
 * TruckCreateModal — Popup tạo mới Đội xe (Xe tải) theo hợp đồng Swagger:
 * - Request: CreateTruckRequest (number*, type*, status*, vehicleCapacity*, isHazmatPlacarded*, licensePlate, licensePlateState, vin, make, model, year, mainDriverId, secondaryDriverId, adrEquipmentIsAdrCertified, adrEquipmentAllowedClasses, adrEquipmentOrangePlateNumber)
 * - Response: ApiResponseTruckView -> TruckView (kèm version, mainDriverName, secondaryDriverName, currentLocationLatitude/Longitude)
 */
export const TruckCreateModal = ({ trigger, onCreated }: TruckCreateModalProps) => {
  const { t } = useTranslation();
  const resourceLabel = t("resources.trucks", { defaultValue: "Xe tải" });

  const { form, formProps, formId, show, submit, frameProps } = useResourceCreateModal<TruckView & BaseRecord>({
    resource: "trucks",
    resourceLabel,
    onCreated,
    onError: (error, form) => {
      const backendErrors = error.errors ?? {};
      if (Object.keys(backendErrors).some((field) => ADR_DEPENDENT_FIELDS.has(field))) {
        form.setFieldValue("adrEquipmentIsAdrCertified", true);
      }
      setTimeout(() => {
        applyBackendFieldErrors(form, backendErrors);
      }, 0);
    },
  });

  return (
    <>
      {trigger(show)}
      <ResourceModalFrame
        {...frameProps}
        cancelText={t("actions.cancel", "Hủy")}
        formId={formId}
        okText={t("actions.create_trucks", {
          defaultValue: t("crud.createResourceButton", {
            resource: resourceLabel,
            defaultValue: "Tạo xe tải",
          }),
        })}
        subtitle={t("crud.createSubtitle", {
          resource: resourceLabel,
          defaultValue: "Điền thông tin chi tiết để thêm mới Xe tải vào hệ thống.",
        })}
        title={t("crud.createTitle", { resource: resourceLabel })}
        width={860}
      >
        <TruckForm
          form={form}
          formId={formId}
          isModal={true}
          onFinish={submit}
          onValuesChange={formProps.onValuesChange}
        />
      </ResourceModalFrame>
    </>
  );
};

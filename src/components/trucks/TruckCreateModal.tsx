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
  onCreated?: (truck: TruckView) => void;
}

/** Hộp thêm nhanh một xe. */
export const TruckCreateModal = ({ trigger, onCreated }: TruckCreateModalProps) => {
  const { t } = useTranslation();
  const resourceLabel = t("resources.trucks");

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
        cancelText={t("actions.cancel")}
        formId={formId}
        okText={t("trucks.create")}
        subtitle={t("trucks.form.createHint")}
        title={t("trucks.form.createTitle")}
        width={860}
      >
        <TruckForm
          form={form}
          formId={formId}
          isModal
          onFinish={submit}
          onValuesChange={formProps.onValuesChange}
        />
      </ResourceModalFrame>
    </>
  );
};

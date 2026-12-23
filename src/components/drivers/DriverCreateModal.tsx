import type { BaseRecord } from "@refinedev/core";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { DriverForm } from "@/components/drivers/DriverForm";
import { useResourceCreateModal } from "@/hooks/resources/useResourceCreateModal";
import type { EmployeeView } from "@/types/handoff.generated";

export interface DriverCreateModalProps {
  trigger: (show: () => void) => ReactNode;
  /** Callback nhận đúng đối tượng EmployeeView của tài xế vừa tạo */
  onCreated?: (driver: EmployeeView) => void;
}

/** DriverCreateModal — Popup thêm tài xế; các ô nhập nằm ở `DriverForm`. */
export const DriverCreateModal = ({ trigger, onCreated }: DriverCreateModalProps) => {
  const { t } = useTranslation();
  const resourceLabel = t("resources.drivers", { defaultValue: "Tài xế" });

  const { form, formProps, formLoading, formId, show, submit, frameProps } = useResourceCreateModal<EmployeeView & BaseRecord>({
    resource: "drivers",
    resourceLabel,
    onCreated,
  });

  return (
    <>
      {trigger(show)}
      <ResourceModalFrame
        {...frameProps}
        cancelText={t("actions.cancel", "Hủy")}
        formId={formId}
        okText={t("actions.create", "Thêm tài xế")}
        subtitle={t("crud.createSubtitle", {
          resource: resourceLabel,
          defaultValue: "Điền hồ sơ tài xế và đơn giá tính lương chuyến hàng.",
        })}
        title={t("crud.createTitle", { resource: resourceLabel })}
        width={760}
      >
        <DriverForm
          disabled={formLoading}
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

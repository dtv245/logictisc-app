/** Hộp thêm nhanh một địa điểm, dùng ở danh sách kho bãi và ngay trong form đơn hàng. */
import type { BaseRecord } from "@refinedev/core";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { TerminalForm } from "@/components/terminals/TerminalForm";
import { useResourceCreateModal } from "@/hooks/resources/useResourceCreateModal";
import type { Terminal } from "@/types/terminals/terminal.types";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { isTerminalCodeTaken, terminalFieldErrors } from "@/utils/terminals/terminalDisplay";

interface TerminalCreateModalProps {
  onCreated?: (terminal: Terminal) => void;
  trigger: (show: () => void) => ReactNode;
}

export const TerminalCreateModal = ({ trigger, onCreated }: TerminalCreateModalProps) => {
  const { t } = useTranslation();
  const { form, formProps, formId, show, submit, frameProps } = useResourceCreateModal<Terminal & BaseRecord>({
    isShownInForm: isTerminalCodeTaken,
    onCreated,
    onError: (error, target) => applyBackendFieldErrors(target, terminalFieldErrors(error, t)),
    resource: "terminals",
    resourceLabel: t("resources.terminals"),
  });

  return (
    <>
      {trigger(show)}
      <ResourceModalFrame
        {...frameProps}
        formId={formId}
        okText={t("terminals.create")}
        subtitle={t("terminals.form.createHint")}
        title={t("terminals.create")}
        width={860}
      >
        <TerminalForm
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

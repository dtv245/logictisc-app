import type { BaseRecord } from "@refinedev/core";
import { type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/resources/ResourceModalFrame";
import { buildResourceMutation } from "@/components/resources/resourceMutation";
import { TerminalForm } from "@/components/terminals/TerminalForm";
import { useResourceCreateModal } from "@/hooks/resources/useResourceCreateModal";
import type { CreateTerminalRequest, Terminal } from "@/types/terminals/terminal.types";

export interface TerminalCreateModalProps {
  trigger: (show: () => void) => ReactNode;
  /** Callback nhận đúng đối tượng Terminal trả về sau khi tạo mới */
  onCreated?: (terminal: Terminal) => void;
}

/**
 * TerminalCreateModal — Popup tạo mới Cảng / Bến bãi (Terminal):
 * - Request: CreateTerminalRequest (name*, code*, countryCode*, type*, notes, addressLine1*, addressLine2, addressCity*, addressState*, addressZipCode*, addressCountry*)
 * - Response: Terminal
 */
export const TerminalCreateModal = ({ trigger, onCreated }: TerminalCreateModalProps) => {
  const { t } = useTranslation();
  const resourceLabel = t("resources.terminals", { defaultValue: "Cảng / Bến bãi" });

  const { form, formProps, formId, show, frameProps } = useResourceCreateModal<Terminal & BaseRecord>({
    resource: "terminals",
    resourceLabel,
    onCreated,
    isShownInForm: (error) => error.statusCode === 409 || error.code === "CONFLICT",
    onError: (error, form) => {
      if (error.statusCode === 409 || error.code === "CONFLICT") {
        form.setFields([
          {
            name: "code",
            errors: ["Mã UN/LOCODE này đã tồn tại trên hệ thống"],
          },
        ]);
      }
    },
  });

  return (
    <>
      {trigger(show)}
      <ResourceModalFrame
        {...frameProps}
        cancelText={t("actions.cancel", "Hủy")}
        formId={formId}
        okText={t("actions.create", "Tạo mới bến bãi")}
        subtitle={t("crud.createSubtitle", {
          resource: resourceLabel,
          defaultValue: "Điền thông tin định danh cảng / bến bãi, mã UN/LOCODE và địa chỉ chi tiết.",
        })}
        title={t("crud.createTitle", { resource: resourceLabel })}
        width={860}
      >
        <TerminalForm
          form={form}
          formId={formId}
          isModal={true}
          onFinish={async (values) => {
            try {
              const payload: CreateTerminalRequest = buildResourceMutation(
                "terminals",
                values as unknown as Record<string, unknown>,
              ) as unknown as CreateTerminalRequest;
              await formProps.onFinish?.(payload as unknown as Record<string, unknown>);
            } catch {
              // Đã được xử lý bởi onMutationError và errorNotification của Refine
            }
          }}
        />
      </ResourceModalFrame>
    </>
  );
};

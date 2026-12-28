import { useModalForm } from "@refinedev/antd";
import { useWarnAboutChange, type BaseRecord } from "@refinedev/core";
import type { FormInstance } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useDiscardConfirm } from "@/hooks/ui/useDiscardConfirm";
import { createApiErrorNotification } from "@/lib/apiErrorNotification";
import { buildResourceMutation } from "@/lib/crud/resourceMutation";
import type { ApiError } from "@/types/api.types";
import { applyBackendFieldErrors, hasBackendFieldErrors } from "@/utils/forms/backendFieldErrors";

interface UseResourceCreateModalOptions<TData> {
  resource: string;
  /** Translated resource name used in the success and error toasts. */
  resourceLabel: string;
  onCreated?: (data: TData) => void;
  /** Runs after every successful create, before `onCreated`. */
  onSuccess?: () => void;
  /**
   * Errors the form shows next to a field itself, so no toast is raised.
   * Backend field errors are always shown in the form.
   */
  isShownInForm?: (error: ApiError) => boolean;
  /** Extra handling of a failed create; backend field errors are applied after it. */
  onError?: (error: ApiError, form: FormInstance<Record<string, unknown>>) => void;
  /** Runs each time the modal opens (e.g. collapse optional sections). */
  onShow?: () => void;
}

/**
 * DUP-03: the shared shell of every "create <resource>" modal — Refine modal
 * form, toasts, backend field errors, discard confirmation and focus return.
 * Each modal keeps only its fields and payload mapping.
 */
export function useResourceCreateModal<TData extends BaseRecord>({
  resource,
  resourceLabel,
  onCreated,
  onSuccess,
  isShownInForm,
  onError,
  onShow,
}: UseResourceCreateModalOptions<TData>) {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const [triggerElement, setTriggerElement] = useState<HTMLElement | null>(null);
  const notificationKey = `create-${resource}`;

  const { form, modalProps, formProps, show, formLoading, close } = useModalForm<
    TData,
    ApiError,
    Record<string, unknown>
  >({
    action: "create",
    resource,
    mutationMode: "pessimistic",
    warnWhenUnsavedChanges: true,
    onMutationSuccess: (data) => {
      onSuccess?.();
      if (data?.data) {
        onCreated?.(data.data);
      }
    },
    successNotification: () => ({
      key: notificationKey,
      message: t("notifications.createSuccess", { resource: resourceLabel }),
      description: t("notifications.success"),
      type: "success",
    }),
    errorNotification: (error) => {
      if (hasBackendFieldErrors(error) || (error && isShownInForm?.(error))) {
        return false;
      }
      return createApiErrorNotification(error, t, {
        key: notificationKey,
        operation: "create",
        resourceLabel,
      });
    },
    onMutationError: (error) => {
      onError?.(error, form);
      applyBackendFieldErrors(form, error.errors ?? {});
    },
  });

  const { warnWhen } = useWarnAboutChange();
  const discardConfirm = useDiscardConfirm(close);

  const handleShow = () => {
    if (document.activeElement instanceof HTMLElement) {
      setTriggerElement(document.activeElement);
    }
    onShow?.();
    show();
  };

  /** Sends the form. A failure is already shown in the form or as a toast, so it is not thrown again. */
  const submit = (values: Record<string, unknown>) =>
    guard(async () => {
      try {
        await formProps.onFinish?.(buildResourceMutation(resource, values));
      } catch {
        // Handled by onMutationError and errorNotification above.
      }
    });

  return {
    form,
    formProps,
    formLoading,
    submit,
    formId: `create-${resource}-form`,
    show: handleShow,
    /** Props for ResourceModalFrame that every create modal shares. */
    frameProps: {
      confirmLoading: formLoading,
      destroyOnHidden: true,
      maskClosable: !warnWhen,
      onCancel: discardConfirm.onCancel,
      onOk: () => {
        if (formLoading) return;
        form.submit();
      },
      open: modalProps.open,
      triggerElement,
    },
  };
}

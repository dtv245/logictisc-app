/**
 * LoadCreate — wizard tạo Load: Vận chuyển → Hàng hóa → Cước & xác nhận.
 * Lưu thành công thì hiện popup bước tiếp theo (không tự điều hướng). "Lưu nháp" giữ form
 * trên trình duyệt này khi chưa đủ dữ liệu bắt buộc của backend.
 */
import { Create, useForm } from "@refinedev/antd";
import type { BaseRecord } from "@refinedev/core";
import { Alert, Button, message } from "antd";
import dayjs from "dayjs";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { prepareCreateLoadValues } from "@/api/loads/geocode.api";
import { routes } from "@/constants/routes";
import { LoadCreatedModal } from "@/components/loads/LoadCreatedModal";
import { LoadForm } from "@/components/loads/LoadForm";
import { LOAD_FORM_DEFAULTS } from "@/components/loads/loadFormConfig";
import { buildLoadCreatePayload } from "@/components/loads/loadCreatePayload";
import { useLoadDraft, restoreLoadDraftValues } from "@/hooks/loads/useLoadDraft";
import { createApiErrorNotification } from "@/lib/apiErrorNotification";
import type { ApiError } from "@/types/api.types";
import type { LoadView } from "@/types/handoff.generated";
import { applyBackendFieldErrors, hasBackendFieldErrors } from "@/utils/forms/backendFieldErrors";

export const LoadCreate = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const isSubmittingRef = useRef(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [created, setCreated] = useState<LoadView | null>(null);
  const [formKey, setFormKey] = useState(0);
  const draft = useLoadDraft();

  const { form, formProps, saveButtonProps } = useForm<LoadView & BaseRecord, ApiError, Record<string, unknown>>({
    action: "create",
    redirect: false,
    resource: "loads",
    warnWhenUnsavedChanges: true,
    // Lỗi từng field hiển thị ngay dưới ô nhập; toast chung chỉ cho lỗi không gắn được vào field.
    errorNotification: (error) => {
      if (hasBackendFieldErrors(error)) return false;
      return createApiErrorNotification(error, t, {
        operation: "create",
        resourceLabel: t("resources.loads", "đơn hàng"),
      });
    },
    successNotification: false,
    onMutationError: (error) => {
      applyBackendFieldErrors(form, error.errors ?? {});
    },
    onMutationSuccess: (data) => {
      draft.clear();
      setCreated((data?.data as LoadView | undefined) ?? null);
    },
  });

  const isBusy = Boolean(saveButtonProps.loading) || isPreparing;

  const resetForNewLoad = () => {
    setCreated(null);
    form.resetFields();
    setFormKey((current) => current + 1);
  };

  const saveDraft = () => {
    if (draft.save(form.getFieldsValue(true) as Record<string, unknown>)) {
      void message.success("Đã lưu nháp trên trình duyệt này");
    }
  };

  return (
    <Create breadcrumb={false} footerButtons={() => null} saveButtonProps={{ ...saveButtonProps, loading: isBusy }} title="Tạo lô hàng mới">
      {draft.draft && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          data-testid="load-draft-banner"
          message={`Có bản nháp lưu lúc ${dayjs(draft.draft.savedAt).format("DD/MM/YYYY HH:mm")}`}
          action={
            <>
              <Button
                size="small"
                type="primary"
                onClick={() => {
                  form.setFieldsValue({ ...LOAD_FORM_DEFAULTS, ...restoreLoadDraftValues(draft.draft!) });
                }}
              >
                Khôi phục
              </Button>
              <Button size="small" style={{ marginInlineStart: 8 }} onClick={draft.clear}>
                Bỏ nháp
              </Button>
            </>
          }
        />
      )}
      <LoadForm
        key={formKey}
        footerActions={
          draft.available ? (
            <Button disabled={isBusy} onClick={saveDraft} data-testid="load-save-draft">
              Lưu nháp
            </Button>
          ) : null
        }
        form={form}
        saveButtonProps={{ ...saveButtonProps, loading: isBusy }}
        onCancel={() => navigate(routes.resources.loads.list)}
        onFinish={async (values) => {
          if (isSubmittingRef.current) return;
          isSubmittingRef.current = true;
          setIsPreparing(true);
          try {
            const sanitized = await prepareCreateLoadValues(values);
            await formProps.onFinish?.(buildLoadCreatePayload(sanitized));
          } finally {
            isSubmittingRef.current = false;
            setIsPreparing(false);
          }
        }}
      />
      <LoadCreatedModal load={created} onClose={resetForNewLoad} />
    </Create>
  );
};

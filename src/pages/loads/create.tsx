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
import { LoadCreatedModal, type LoadCreatedItemsNotice } from "@/components/loads/form/LoadCreatedModal";
import { LoadForm } from "@/components/loads/form/LoadForm";
import { LOAD_FORM_DEFAULTS } from "@/components/loads/form/loadFormConfig";
import { buildLoadCreatePayload } from "@/components/loads/form/loadCreatePayload";
import { useLoadDraft, restoreLoadDraftValues } from "@/hooks/loads/useLoadDraft";
import { useReplaceLoadItems } from "@/hooks/loads/useLoadItems";
import { createApiErrorNotification } from "@/lib/apiErrorNotification";
import type { ApiError } from "@/types/api.types";
import type { LoadView } from "@/types/handoff.generated";
import type { LoadItemFormRow, LoadItemRequest } from "@/types/loads/loadItems.types";
import { apiErrorText } from "@/utils/apiErrorText";
import { VOLUME_TOLERANCE_M3, WEIGHT_TOLERANCE_KG, checkMeasure, toLoadItemRequests } from "@/utils/loads/loadItemsPayload";
import { applyBackendFieldErrors, hasBackendFieldErrors } from "@/utils/forms/backendFieldErrors";

export const LoadCreate = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const isSubmittingRef = useRef(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [created, setCreated] = useState<LoadView | null>(null);
  const [formKey, setFormKey] = useState(0);
  const draft = useLoadDraft();
  const pendingItemsRef = useRef<LoadItemRequest[]>([]);
  const [itemsNotice, setItemsNotice] = useState<LoadCreatedItemsNotice | null>(null);
  const replaceLoadItems = useReplaceLoadItems();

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
      const load = (data?.data as LoadView | undefined) ?? null;
      setCreated(load);
      const items = pendingItemsRef.current;
      pendingItemsRef.current = [];
      if (load?.id && items.length) {
        // Load đã tạo xong; dòng hàng lưu riêng (PUT /items). Lỗi không làm mất Load: báo để nhập lại ở trang chi tiết.
        replaceLoadItems(String(load.id), items)
          .then((saved) => setItemsNotice({ type: "success", message: `Đã lưu ${saved.items.length} dòng hàng.` }))
          .catch((error: unknown) =>
            setItemsNotice({
              type: "warning",
              message: `Chưa lưu được chi tiết hàng hóa (${apiErrorText(error, t, "lỗi không xác định")}). Đơn hàng đã được tạo; nhập lại ở tab Tổng quan của đơn.`,
            }),
          );
      }
    },
  });

  const isBusy = Boolean(saveButtonProps.loading) || isPreparing;

  const resetForNewLoad = () => {
    setCreated(null);
    setItemsNotice(null);
    form.resetFields();
    setFormKey((current) => current + 1);
  };

  const saveDraft = () => {
    if (draft.save(form.getFieldsValue(true) as Record<string, unknown>)) {
      void message.success("Đã lưu nháp trên trình duyệt này");
    }
  };

  return (
    <Create breadcrumb={false} footerButtons={() => null} saveButtonProps={{ ...saveButtonProps, loading: isBusy }} title="Tạo đơn hàng mới">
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
        onValuesChange={formProps.onValuesChange}
        saveButtonProps={{ ...saveButtonProps, loading: isBusy }}
        onCancel={() => navigate(routes.resources.loads.list)}
        onFinish={async (values) => {
          if (isSubmittingRef.current) return;
          isSubmittingRef.current = true;
          setIsPreparing(true);
          try {
            const items = toLoadItemRequests(values.items as LoadItemFormRow[] | undefined);
            const weight = checkMeasure(
              (values.items as LoadItemFormRow[] | undefined ?? []).filter((row) => row?.description?.trim()).map((row) => row.weightKg),
              (values.weightKg as number | null | undefined) ?? null,
              WEIGHT_TOLERANCE_KG,
            );
            const volume = checkMeasure(
              (values.items as LoadItemFormRow[] | undefined ?? []).filter((row) => row?.description?.trim()).map((row) => row.volumeM3),
              (values.volumeM3 as number | null | undefined) ?? null,
              VOLUME_TOLERANCE_M3,
            );
            if (!weight.matches || !volume.matches) {
              void message.error("Tổng trọng lượng/thể tích các dòng hàng chưa khớp với tổng của đơn. Hãy sửa trước khi tạo.");
              return;
            }
            pendingItemsRef.current = items;
            const sanitized = await prepareCreateLoadValues(values);
            await formProps.onFinish?.(buildLoadCreatePayload(sanitized));
          } finally {
            isSubmittingRef.current = false;
            setIsPreparing(false);
          }
        }}
      />
      <LoadCreatedModal load={created} onClose={resetForNewLoad} itemsNotice={itemsNotice} />
    </Create>
  );
};

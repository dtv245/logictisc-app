import { App, type FormInstance } from "antd";
import { useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";

/**
 * Hỏi bằng modal antd trước khi đóng hộp thoại không dùng `useModalForm` của Refine
 * khi form đã có thay đổi chưa lưu (`onValuesChange` hoặc `form.isFieldsTouched()`).
 * Chưa sửa gì thì đóng ngay.
 */
export const useFormDiscardConfirm = (
  form: Pick<FormInstance, "isFieldsTouched">,
  onClose: () => void,
  isDirty?: () => boolean,
) => {
  const { t } = useTranslation();
  const { modal } = App.useApp();
  const dirtyRef = useRef(false);

  const markDirty = useCallback(() => {
    dirtyRef.current = true;
  }, []);

  const resetDirty = useCallback(() => {
    dirtyRef.current = false;
  }, []);

  const onCancel = useCallback(() => {
    const dirty = dirtyRef.current || (isDirty ? isDirty() : form.isFieldsTouched());
    if (!dirty) {
      dirtyRef.current = false;
      onClose();
      return;
    }

    modal.confirm({
      cancelText: t("crud.discardCancel"),
      content: t("crud.discardContent"),
      okButtonProps: { danger: true },
      okText: t("crud.discardOk"),
      onOk: () => {
        dirtyRef.current = false;
        onClose();
      },
      title: t("crud.discardTitle"),
    });
  }, [form, isDirty, modal, onClose, t]);

  return { markDirty, onCancel, resetDirty };
};

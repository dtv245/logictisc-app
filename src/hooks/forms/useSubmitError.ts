/** Lỗi khi gửi form: lỗi của ô nào hiện dưới ô đó, còn lại trả về một câu kèm mã yêu cầu cho đầu hộp (C-08). */
import type { FormInstance } from "antd";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  focusFirstFormError,
  mapBackendFieldErrors,
  type BackendFieldErrorMap,
  type FieldErrorFormTarget,
  type FormFieldNameMap,
} from "@/utils/forms/backendFieldErrors";
import { apiErrorText } from "@/utils/http/apiErrorText";

interface SubmitErrorOptions {
  /** Mã lỗi của backend thuộc về một ô, ví dụ mã kỳ lương bị trùng. */
  codeFields?: Readonly<Record<string, string>>;
  /** Tên trường của backend khác tên ô trên form. */
  fieldMap?: FormFieldNameMap;
}

const pathOf = (name: unknown) => (Array.isArray(name) ? name : [name]).join(".");

export const useSubmitError = (
  // Mỗi form một kiểu dữ liệu, ở đây chỉ cần gắn lỗi và cuộn tới ô.
  form: Pick<FormInstance, "getFieldsError" | "scrollToField" | "setFields">,
  { codeFields, fieldMap }: SubmitErrorOptions = {},
) => {
  const { t } = useTranslation();
  const [failure, setFailure] = useState<{ code?: string; message: string } | null>(null);

  /** Trả `true` khi lỗi đã nằm dưới ô, không còn gì để hiện ở đầu hộp. */
  const fail = useCallback((cause: unknown): boolean => {
    const { code, errors, requestId } = (cause ?? {}) as { code?: string; errors?: BackendFieldErrorMap; requestId?: string | null };
    const message = apiErrorText(cause, t, t("notifications.apiFallback.generic"));
    const target = form as unknown as FieldErrorFormTarget;
    const known = new Set(form.getFieldsError().map(({ name }) => pathOf(name)));
    const field = code ? codeFields?.[code] : undefined;
    const fields = (field ? [{ errors: [message], name: field }] : mapBackendFieldErrors(errors ?? {}, fieldMap))
      .filter(({ name }) => known.has(pathOf(name)));
    if (fields.length > 0) {
      target.setFields(fields);
      focusFirstFormError(target, fields);
      setFailure(null);
      return true;
    }
    setFailure({ code, message: requestId ? `${message} ${t("bootstrap.requestId.label")}: ${requestId}` : message });
    return false;
  }, [codeFields, fieldMap, form, t]);

  const clear = useCallback(() => setFailure(null), []);
  return { clear, code: failure?.code, fail, message: failure?.message ?? null };
};

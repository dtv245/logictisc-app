/** Sửa mã giao dịch và diễn giải của phiếu đang chờ. Backend không cho sửa số tiền. */
import { useNotification, useWarnAboutChange } from "@refinedev/core";
import { Alert, Form, Input } from "antd";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { FormFooterBar } from "@/components/forms/FormFooterBar";
import { FormSection } from "@/components/forms/FormSection";
import { recordPath, routes } from "@/constants/routes";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { usePaymentCommand } from "@/hooks/payments/usePaymentCommand";
import { useDiscardConfirm } from "@/hooks/ui/useDiscardConfirm";
import type { UpdatePaymentRequest } from "@/types/payments/payment.dto";
import type { Payment } from "@/types/payments/payments.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { allowUnsavedNavigation } from "@/utils/forms/unsavedGuardBypass";

export const PaymentNoteForm = ({ payment }: { payment: Payment }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const guard = useSubmitGuard();
  const { setWarnWhen } = useWarnAboutChange();
  const { open: notify } = useNotification();
  const [form] = Form.useForm();
  const { error, isSaving, run } = usePaymentCommand();
  const back = () => navigate(recordPath(routes.resources.payments.show, payment.id));
  const discard = useDiscardConfirm(back);

  const save = ({ description, referenceNumber }: UpdatePaymentRequest) =>
    guard(async () => {
      // Xóa trắng ô là xóa ghi chú cũ, nên gửi `null` thay vì bỏ qua.
      const saved = await run(
        (commands) => commands.update(payment.id, { description: description?.trim() || null, referenceNumber: referenceNumber?.trim() || null }),
        { onError: (failure) => applyBackendFieldErrors(form, failure.errors ?? {}), payment },
      );
      if (!saved) return;
      setWarnWhen(false);
      allowUnsavedNavigation();
      notify?.({ message: t("payments.edit.saved"), type: "success" });
      back();
    });

  return (
    <Form
      disabled={isSaving}
      form={form}
      initialValues={{ description: payment.description, referenceNumber: payment.referenceNumber }}
      layout="vertical"
      onFinish={(values: UpdatePaymentRequest) => void save(values)}
      onKeyDown={preventEnterSubmit}
      onValuesChange={() => setWarnWhen(true)}
    >
      {error ? (
        <Alert message={apiErrorText(error, t, t("queryError.title"))} showIcon style={{ marginBottom: 16 }} type="error" />
      ) : null}
      <FormSection description={t("payments.edit.note")} title={t("payments.edit.title")}>
        <Form.Item label={t("payments.form.reference")} name="referenceNumber">
          <Input allowClear placeholder={t("payments.form.referenceHint")} />
        </Form.Item>
        <Form.Item label={t("payments.form.description")} name="description">
          <Input.TextArea allowClear autoSize={{ maxRows: 6, minRows: 2 }} placeholder={t("payments.form.descriptionHint")} />
        </Form.Item>
      </FormSection>
      <FormFooterBar onCancel={discard.onCancel} saveButtonProps={{ loading: isSaving }} />
    </Form>
  );
};

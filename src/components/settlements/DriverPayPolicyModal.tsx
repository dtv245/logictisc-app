import { useWarnAboutChange } from "@refinedev/core";
import { Form } from "antd";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { DriverPayPolicyForm } from "@/components/settlements/DriverPayPolicyForm";
import { useSubmitError } from "@/hooks/forms/useSubmitError";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useDiscardConfirm } from "@/hooks/ui/useDiscardConfirm";
import type { DriverPayPolicyFormValues, DriverPayPolicyRequest, DriverPayPolicyView } from "@/types/drivers/driverPayPolicy.dto";

const FORM_ID = "driver-pay-policy-form";
/** Form nhập theo km và phần trăm, backend lưu theo dặm và tỷ lệ. */
const BACKEND_FIELDS = { perMileRate: "perKmRate", revenuePercentage: "revenuePercentageInput" } as const;

export interface DriverPayPolicyModalProps {
  open: boolean;
  /** Có giá trị thì popup tạo phiên bản kế tiếp của chính sách này. */
  previousPolicy?: DriverPayPolicyView;
  isSubmitting: boolean;
  onClose: () => void;
  /** Trả về `true` khi backend đã lưu; lỗi ném ra để hiện trong hộp. */
  onSubmit: (request: DriverPayPolicyRequest) => Promise<boolean>;
}

/** Popup tạo chính sách trả lương hoặc phiên bản mới; các ô nhập nằm ở `DriverPayPolicyForm`. */
export const DriverPayPolicyModal = ({
  open,
  previousPolicy,
  isSubmitting,
  onClose,
  onSubmit,
}: DriverPayPolicyModalProps) => {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const { setWarnWhen, warnWhen } = useWarnAboutChange();
  const [form] = Form.useForm<DriverPayPolicyFormValues>();
  const problem = useSubmitError(form, { fieldMap: BACKEND_FIELDS });
  const { onCancel } = useDiscardConfirm(() => {
    problem.clear();
    onClose();
  });

  const handleSubmit = (request: DriverPayPolicyRequest) =>
    guard(async () => {
      problem.clear();
      try {
        if (await onSubmit(request)) setWarnWhen(false);
      } catch (error) {
        problem.fail(error);
      }
    });

  return (
    <ResourceModalFrame
      confirmLoading={isSubmitting}
      errorAlert={problem.message}
      formId={FORM_ID}
      maskClosable={!warnWhen}
      okText={previousPolicy ? t("settlements.submitNewVersion") : t("settlements.submitCreatePolicy")}
      onCancel={onCancel}
      open={open}
      subtitle={previousPolicy ? undefined : t("settlements.createPolicySubtitle")}
      title={previousPolicy ? t("settlements.newVersionTitle") : t("settlements.createPolicyTitle")}
    >
      <DriverPayPolicyForm
        disabled={isSubmitting}
        form={form}
        formId={FORM_ID}
        onSubmit={(request) => void handleSubmit(request)}
        onValuesChange={() => setWarnWhen(true)}
        previousPolicy={previousPolicy}
      />
    </ResourceModalFrame>
  );
};

import { useWarnAboutChange } from "@refinedev/core";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { DriverPayPolicyForm } from "@/components/settlements/DriverPayPolicyForm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useDiscardConfirm } from "@/hooks/ui/useDiscardConfirm";
import type { DriverPayPolicyRequest, DriverPayPolicyView } from "@/types/drivers/driverPayPolicy.dto";

const FORM_ID = "driver-pay-policy-form";

export interface DriverPayPolicyModalProps {
  open: boolean;
  /** Có giá trị thì popup tạo phiên bản kế tiếp của chính sách này. */
  previousPolicy?: DriverPayPolicyView;
  isSubmitting: boolean;
  onClose: () => void;
  /** Trả về `true` khi backend đã lưu. */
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
  const { onCancel } = useDiscardConfirm(onClose);

  const handleSubmit = (request: DriverPayPolicyRequest) =>
    guard(async () => {
      if (await onSubmit(request)) setWarnWhen(false);
    });

  return (
    <ResourceModalFrame
      confirmLoading={isSubmitting}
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
        formId={FORM_ID}
        onSubmit={(request) => void handleSubmit(request)}
        onValuesChange={() => setWarnWhen(true)}
        previousPolicy={previousPolicy}
      />
    </ResourceModalFrame>
  );
};

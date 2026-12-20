/**
 * LoadForm — form tạo/sửa Load.
 *
 * - Trang tạo mới: wizard 3 bước (Vận chuyển → Hàng hóa → Cước & xác nhận), quay lại sửa được;
 *   mỗi bước chỉ validate field của bước đó. Mọi bước luôn được mount (ẩn bằng CSS) để giá trị,
 *   watcher và báo giá không bị mất khi chuyển bước.
 * - Popup tạo nhanh / trang sửa: một trang liền gồm đủ các nhóm.
 * - Giao diện dùng km/kg/m³ (`distanceKm`, `weightKg`, `volumeM3`); trang gọi `toLoadApiUnits`
 *   trước khi gửi và `fromLoadApiUnits` khi nạp bản ghi.
 */
import { Button, Col, Form, type ButtonProps, type FormInstance, type FormProps, Input, Row, Space, Steps } from "antd";
import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { FormFooterBar } from "@/components/forms/FormFooterBar";
import { FormSection } from "@/components/forms/FormSection";
import { LOAD_FORM_DEFAULTS, LOAD_STEP_FIELDS } from "@/components/loads/loadFormConfig";
import {
  LoadAssignmentSection,
  LoadCargoSection,
  LoadGeneralSection,
  LoadStopSection,
} from "@/components/loads/LoadFormSections";
import { LoadRoutePricingPanel } from "@/components/loads/LoadRoutePricingPanel";
import { LoadReviewSummary } from "@/components/loads/LoadReviewSummary";
import { LoadSummaryPanel } from "@/components/loads/LoadSummaryPanel";

export interface LoadFormProps {
  form: FormInstance;
  formId?: string;
  initialValues?: Record<string, unknown>;
  onFinish?: (values: Record<string, unknown>) => void;
  onFinishFailed?: FormProps["onFinishFailed"];
  saveButtonProps?: ButtonProps;
  isEdit?: boolean;
  isModal?: boolean;
  onCancel?: () => void;
  /** Hành động phụ ở góc trái footer (Lưu nháp, Lưu & tạo tiếp…). */
  footerActions?: ReactNode;
}


const STEP_TITLES = ["Thông tin vận chuyển", "Hàng hóa", "Cước & xác nhận"];

export const LoadForm = ({
  form,
  formId,
  initialValues,
  onFinish,
  onFinishFailed,
  saveButtonProps,
  isEdit = false,
  isModal = false,
  onCancel,
  footerActions,
}: LoadFormProps) => {
  const { t } = useTranslation();
  const isWizard = !isEdit && !isModal;
  const [step, setStep] = useState(0);
  const [manualPricingOverride, setManualPricingOverride] = useState(false);
  const defaultValues = useMemo(() => ({ ...LOAD_FORM_DEFAULTS, ...initialValues }), [initialValues]);
  const isLastStep = step === STEP_TITLES.length - 1;

  const goNext = async () => {
    try {
      await form.validateFields(LOAD_STEP_FIELDS[step]);
      setStep((current) => Math.min(current + 1, STEP_TITLES.length - 1));
      window.scrollTo?.({ top: 0 });
    } catch {
      // antd hiển thị lỗi ngay dưới từng ô; giữ nguyên bước hiện tại.
    }
  };

  // Bước sau chỉ mở khi các bước trước hợp lệ; bấm lùi luôn được.
  const goTo = async (target: number) => {
    if (target <= step) {
      setStep(target);
      return;
    }
    for (let index = step; index < target; index += 1) {
      try {
        await form.validateFields(LOAD_STEP_FIELDS[index]);
      } catch {
        setStep(index);
        return;
      }
    }
    setStep(target);
  };

  const stepStyle = (index: number) => (isWizard && index !== step ? { display: "none" } : undefined);

  const pricing = (
    <FormSection id="charges-assignment" title="Cước vận chuyển" description="Giá do hệ thống tính theo bảng giá của doanh nghiệp">
      <LoadRoutePricingPanel
        form={form}
        isEdit={isEdit}
        manualOverride={manualPricingOverride}
        onToggleManualOverride={setManualPricingOverride}
      />
      <LoadAssignmentSection />
    </FormSection>
  );

  return (
    <Form
      form={form}
      id={formId}
      layout="vertical"
      validateTrigger="onBlur"
      scrollToFirstError
      initialValues={defaultValues}
      onFinish={onFinish}
      onFinishFailed={onFinishFailed}
    >
      <Form.Item name="isInProximity" hidden>
        <Input />
      </Form.Item>
      <Form.Item name="expectedVersion" hidden>
        <Input />
      </Form.Item>

      {isWizard && (
        <Steps
          current={step}
          onChange={(target) => void goTo(target)}
          items={STEP_TITLES.map((title) => ({ title }))}
          style={{ marginBottom: 24 }}
          data-testid="load-form-steps"
        />
      )}

      <Row gutter={[24, 0]}>
        <Col xs={24} lg={isModal ? 24 : 17} xl={isModal ? 24 : 18}>
          <div style={stepStyle(0)} data-testid="load-step-0">
            <LoadGeneralSection form={form} />
            <LoadStopSection form={form} kind="pickup" standalone={isWizard} />
            <LoadStopSection form={form} kind="delivery" standalone={isWizard} />
          </div>
          <div style={stepStyle(1)} data-testid="load-step-1">
            <LoadCargoSection form={form} />
          </div>
          <div style={stepStyle(2)} data-testid="load-step-2">
            {pricing}
            {isWizard && <LoadReviewSummary form={form} manualOverride={manualPricingOverride} />}
          </div>
        </Col>
        {!isModal && (
          <Col xs={24} lg={7} xl={6}>
            <div style={{ position: "sticky", top: 88 }}>
              <LoadSummaryPanel form={form} />
            </div>
          </Col>
        )}
      </Row>

      {!isModal && (
        <FormFooterBar
          extra={
            <Space wrap>
              {isWizard && step > 0 && (
                <Button onClick={() => setStep((current) => current - 1)} data-testid="load-step-back">
                  Quay lại
                </Button>
              )}
              {footerActions}
            </Space>
          }
          onCancel={onCancel}
          saveButtonProps={
            isWizard && !isLastStep
              ? { htmlType: "button", onClick: () => void goNext(), children: "Tiếp tục" }
              : { ...saveButtonProps, onClick: undefined }
          }
          saveText={
            isWizard && !isLastStep
              ? "Tiếp tục"
              : isEdit
                ? t("actions.save", "Cập nhật đơn hàng")
                : "Xác nhận tạo Load"
          }
        />
      )}
    </Form>
  );
};

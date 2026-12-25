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
import { Button, Col, Form, type FormProps, Input, Row, Space, Steps } from "antd";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { FormFooterBar } from "@/components/forms/FormFooterBar";
import { FormSection } from "@/components/forms/FormSection";
import { LOAD_FORM_DEFAULTS, LOAD_STEP_FIELDS } from "@/components/loads/form/loadFormConfig";
import {
  LoadAssignmentSection,
  LoadCargoSection,
  LoadGeneralSection,
  LoadStopSection,
} from "@/components/loads/form/LoadFormSections";
import { LoadRoutePricingPanel } from "@/components/loads/form/LoadRoutePricingPanel";
import { LoadReviewSummary } from "@/components/loads/form/LoadReviewSummary";
import { LoadSummaryPanel } from "@/components/loads/form/LoadSummaryPanel";
import type { EntityFormProps } from "@/types/crud/entityForm.types";

export interface LoadFormProps extends EntityFormProps {
  onFinishFailed?: FormProps["onFinishFailed"];
  /** Hành động phụ ở góc trái footer (Lưu nháp, Lưu & tạo tiếp…). */
  footerActions?: ReactNode;
}


const STEP_TITLES = ["Thông tin vận chuyển", "Hàng hóa", "Cước & xác nhận"];
/** Thời gian chặn submit sau khi vừa sang bước xác nhận (đủ dài cho một cú bấm đúp). */
export const WIZARD_SUBMIT_GUARD_MS = 800;

export const LoadForm = ({
  form,
  formId,
  initialValues,
  onFinish,
  onFinishFailed,
  onValuesChange,
  saveButtonProps,
  disabled,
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
  // Nút "Tiếp tục" đổi thành "Tạo đơn hàng" ngay tại chỗ khi sang bước cuối: bấm đúp sẽ
  // rơi vào nút submit và tạo Load khi người dùng chưa xem bước xác nhận. Khóa nút (và chặn submit,
  // kể cả Enter) trong một khoảng ngắn sau khi vào bước cuối.
  const [confirmArmed, setConfirmArmed] = useState(true);
  const confirmArmedRef = useRef(true);
  const armTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(armTimer.current), []);
  const changeStep = (next: number) => {
    setStep(next);
    if (!isWizard || next !== STEP_TITLES.length - 1) return;
    window.clearTimeout(armTimer.current);
    confirmArmedRef.current = false;
    setConfirmArmed(false);
    armTimer.current = window.setTimeout(() => {
      confirmArmedRef.current = true;
      setConfirmArmed(true);
    }, WIZARD_SUBMIT_GUARD_MS);
  };
  const handleFinish = (values: Record<string, unknown>) => {
    if (isWizard && !confirmArmedRef.current) return;
    onFinish?.(values);
  };

  const goNext = async () => {
    try {
      await form.validateFields(LOAD_STEP_FIELDS[step]);
      changeStep(Math.min(step + 1, STEP_TITLES.length - 1));
      window.scrollTo?.({ top: 0 });
    } catch {
      // antd hiển thị lỗi ngay dưới từng ô; giữ nguyên bước hiện tại.
    }
  };

  // Bước sau chỉ mở khi các bước trước hợp lệ; bấm lùi luôn được.
  const goTo = async (target: number) => {
    if (target <= step) {
      changeStep(target);
      return;
    }
    for (let index = step; index < target; index += 1) {
      try {
        await form.validateFields(LOAD_STEP_FIELDS[index]);
      } catch {
        changeStep(index);
        return;
      }
    }
    changeStep(target);
  };

  const stepStyle = (index: number) => (isWizard && index !== step ? { display: "none" } : undefined);

  const pricing = (
    <FormSection id="charges-assignment" title="Cước vận chuyển" description="Giá do hệ thống tính theo bảng giá của doanh nghiệp">
      <LoadRoutePricingPanel
        form={form}
        isEdit={isEdit}
        manualOverride={manualPricingOverride}
        // PUT /api/loads chưa nhận lý do sửa giá, nên chỉ cho nhập giá tay lúc tạo đơn.
        onToggleManualOverride={isEdit ? undefined : setManualPricingOverride}
      />
      <LoadAssignmentSection />
    </FormSection>
  );

  return (
    <Form
      disabled={disabled}
      form={form}
      id={formId}
      layout="vertical"
      validateTrigger="onBlur"
      scrollToFirstError
      initialValues={defaultValues}
      onFinish={handleFinish}
      onFinishFailed={onFinishFailed}
      onValuesChange={onValuesChange}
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
            <LoadGeneralSection form={form} isEdit={isEdit} />
            <LoadStopSection form={form} kind="pickup" standalone={isWizard} />
            <LoadStopSection form={form} kind="delivery" standalone={isWizard} />
          </div>
          <div style={stepStyle(1)} data-testid="load-step-1">
            <LoadCargoSection form={form} showItems={isWizard} />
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
                <Button onClick={() => changeStep(step - 1)} data-testid="load-step-back">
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
              : { ...saveButtonProps, onClick: undefined, disabled: Boolean(saveButtonProps?.disabled) || (isWizard && !confirmArmed) }
          }
          saveText={
            isWizard && !isLastStep
              ? "Tiếp tục"
              : isEdit
                ? t("crud.saveChanges", "Lưu thay đổi")
                : "Tạo đơn hàng"
          }
        />
      )}
    </Form>
  );
};

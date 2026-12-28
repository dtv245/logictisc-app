/** Tính quyết toán của một tài xế trong một kỳ đang mở. */
import { CanAccess } from "@refinedev/core";
import { Alert, Button, Flex, Form, Select } from "antd";
import { useTranslation } from "react-i18next";

import { PayPeriodCreateButton } from "@/components/crud/PayPeriodCreateButton";
import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { LinkButton } from "@/components/ui/LinkButton";
import { routes } from "@/constants/routes";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitError } from "@/hooks/forms/useSubmitError";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useCalculateSettlement, usePayPeriods } from "@/hooks/settlements/settlement.query";
import { useSettlementDrivers } from "@/hooks/settlements/useSettlementDrivers";
import { useSettlementText } from "@/hooks/settlements/useSettlementText";
import type { CalculateSettlementPayload, DriverSettlementView } from "@/types/settlements/settlement.dto";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { isStatus } from "@/utils/status/statusMatch";

const FORM_ID = "calculate-settlement-form";
/** Tài xế chưa có chính sách trả lương thì phải lập chính sách trước. */
const NO_POLICY = "DRIVER_PAY_POLICY_UNAVAILABLE";

interface CalculateSettlementModalProps {
  onClose: () => void;
  onSuccess: (settlement: DriverSettlementView) => void;
  open: boolean;
}

const CalculateForm = ({ onClose, onSuccess }: Omit<CalculateSettlementModalProps, "open">) => {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const text = (key: string) => t(`driverSettlements.form.${key}`);
  const [form] = Form.useForm<CalculateSettlementPayload>();
  const discard = useFormDiscardConfirm(form, onClose);
  const problem = useSubmitError(form);
  const { periodText } = useSettlementText();
  const { isError: isPeriodsError, isLoading: isLoadingPeriods, payPeriods, refetch } = usePayPeriods();
  const drivers = useSettlementDrivers();
  const { calculateSettlement, isCalculating } = useCalculateSettlement();
  const openPeriods = payPeriods.filter(({ status }) => isStatus(status, "OPEN"));

  const submit = (values: CalculateSettlementPayload) =>
    guard(async () => {
      problem.clear();
      try {
        const settlement = await calculateSettlement(values);
        if (settlement) onSuccess(settlement);
      } catch (error) {
        problem.fail(error);
      }
    });

  return (
    <ResourceModalFrame
      confirmLoading={isCalculating}
      errorAlert={problem.message && problem.code === NO_POLICY ? (
        <Flex align="center" gap={8} justify="space-between" wrap>
          {problem.message}
          <CanAccess action="POLICY_VIEW" resource="driver-pay-policies">
            <LinkButton size="small" to={routes.resources.settlements.policies}>{text("openPolicies")}</LinkButton>
          </CanAccess>
        </Flex>
      ) : problem.message}
      formId={FORM_ID}
      okText={text("submit")}
      onCancel={discard.onCancel}
      open
      size="compact"
      subtitle={text("text")}
      title={text("title")}
    >
      {!isLoadingPeriods && !isPeriodsError && openPeriods.length === 0 ? (
        <Alert
          action={
            <PayPeriodCreateButton
              onCreated={({ id }) => form.setFieldsValue({ payPeriodId: id })}
              size="small"
              type="primary"
            />
          }
          message={text("noPeriod")}
          showIcon
          style={{ marginBottom: 16 }}
          type="warning"
        />
      ) : null}
      {isPeriodsError ? (
        <Alert
          action={<Button onClick={refetch} size="small">{t("actions.retry")}</Button>}
          message={text("periodFailed")}
          showIcon
          style={{ marginBottom: 16 }}
          type="error"
        />
      ) : null}
      <Form
        form={form}
        id={FORM_ID}
        layout="vertical"
        onFinish={(values) => void submit(values)}
        onKeyDown={preventEnterSubmit}
        scrollToFirstError
        validateTrigger="onBlur"
      >
        <Form.Item
          extra={drivers.isLimited ? text("driverLimited") : undefined}
          label={text("driver")}
          name="driverId"
          rules={[{ message: text("driverRequired"), required: true }]}
        >
          <Select loading={drivers.isLoading} optionFilterProp="label" options={drivers.choices} placeholder={text("driverHint")} showSearch />
        </Form.Item>
        <Form.Item label={text("period")} name="payPeriodId" rules={[{ message: text("periodRequired"), required: true }]}>
          <Select
            loading={isLoadingPeriods}
            notFoundContent={isLoadingPeriods ? undefined : text("noPeriod")}
            options={openPeriods.map((period) => ({ label: periodText(period), value: period.id }))}
            placeholder={text("periodHint")}
          />
        </Form.Item>
      </Form>
    </ResourceModalFrame>
  );
};

export const CalculateSettlementModal = ({ open, ...props }: CalculateSettlementModalProps) => (open ? <CalculateForm {...props} /> : null);

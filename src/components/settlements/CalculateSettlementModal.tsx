/** Tính quyết toán của một tài xế trong một kỳ đang mở. */
import { Form, Modal, Select, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useCalculateSettlement, usePayPeriods } from "@/hooks/settlements/settlement.query";
import { useSettlementDrivers } from "@/hooks/settlements/useSettlementDrivers";
import { useSettlementText } from "@/hooks/settlements/useSettlementText";
import type { CalculateSettlementPayload, DriverSettlementView } from "@/types/settlements/settlement.dto";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { isStatus } from "@/utils/status/statusMatch";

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
  const { periodText } = useSettlementText();
  const { isLoading: isLoadingPeriods, payPeriods } = usePayPeriods();
  const drivers = useSettlementDrivers();
  const { calculateSettlement, isCalculating } = useCalculateSettlement();
  const openPeriods = payPeriods.filter(({ status }) => isStatus(status, "OPEN"));

  const submit = (values: CalculateSettlementPayload) =>
    guard(async () => {
      const settlement = await calculateSettlement(values);
      if (settlement) onSuccess(settlement);
    });

  return (
    <Modal
      cancelButtonProps={{ disabled: isCalculating }}
      cancelText={t("actions.cancel")}
      closable={!isCalculating}
      confirmLoading={isCalculating}
      keyboard={!isCalculating}
      maskClosable={!isCalculating}
      okText={text("submit")}
      onCancel={discard.onCancel}
      onOk={form.submit}
      open
      title={text("title")}
    >
      <Typography.Paragraph type="secondary">{text("text")}</Typography.Paragraph>
      <Form form={form} layout="vertical" onFinish={(values) => void submit(values)} onKeyDown={preventEnterSubmit}>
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
    </Modal>
  );
};

export const CalculateSettlementModal = ({ open, ...props }: CalculateSettlementModalProps) => (open ? <CalculateForm {...props} /> : null);

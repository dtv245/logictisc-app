/** Bốn bước của một quyết toán: tính công, kiểm tra lệch km, duyệt, khóa để chuyển bảng lương. */
import { Card, Steps } from "antd";
import { useTranslation } from "react-i18next";

import { useSettlementText } from "@/hooks/settlements/useSettlementText";
import type { DriverSettlementView } from "@/types/settlements/settlement.dto";
import { settlementStep } from "@/utils/settlements/settlementRows";

export const SettlementSteps = ({ settlement }: { settlement: DriverSettlementView }) => {
  const { t } = useTranslation();
  const { day } = useSettlementText();
  const { approvedAt, calculatedAt, lockedAt, status } = settlement;
  const step = settlementStep(status);
  if (step === undefined) return null;
  const text = (key: string) => t(`driverSettlements.steps.${key}`);
  const dayOf = (value: string | null) => (value ? day(value) : undefined);

  return (
    <Card>
      <Steps
        aria-label={text("label")}
        current={step}
        items={[
          { description: dayOf(calculatedAt), title: text("calculated") },
          { description: step === 1 ? text("doing") : undefined, title: text("check") },
          { description: step === 2 ? text("waiting") : dayOf(approvedAt), title: text("approve") },
          { description: step === 3 ? text("toLock") : status === "PAID" ? text("paid") : dayOf(lockedAt), title: text("lock") },
        ]}
        size="small"
        status={status === "VALIDATION_REQUIRED" ? "error" : "process"}
      />
    </Card>
  );
};

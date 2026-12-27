/** Khung bên phải trang thêm tài xế: đã đủ để nhận chuyến chưa, còn thiếu gì, và hai nút lưu. */
import { Button, Card, Flex, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { ConditionIcon } from "@/components/ui/ConditionIcon";
import type { IntakeCheck } from "@/utils/drivers/driverIntake";

const ICON_STATES = { bad: "fail", missing: "warn", ok: "ok" } as const;

interface DriverReadyCardProps {
  checks: readonly IntakeCheck[];
  isSaving: boolean;
  /** Hạng bằng xe đang chọn cần có. */
  neededClass?: string | null;
  onSave: (isReady: boolean) => void;
}

export const DriverReadyCard = ({ checks, isSaving, neededClass, onSave }: DriverReadyCardProps) => {
  const { t } = useTranslation();
  const isReady = checks.every(({ state }) => state === "ok");

  return (
    <Card className="form-aside" title={t("drivers.form.ready")}>
      <Flex gap={12} vertical>
        <Flex className="plain-list" component="ul" gap={12} vertical>
          {checks.map(({ key, state }) => (
            <Flex align="flex-start" component="li" gap={8} key={key}>
              <ConditionIcon state={ICON_STATES[state]} />
              {t(`drivers.form.checks.${key}.${state}`, { value: neededClass })}
            </Flex>
          ))}
        </Flex>
        <Button block disabled={!isReady} loading={isSaving} onClick={() => onSave(true)} type="primary">
          {t("drivers.form.saveReady")}
        </Button>
        <Button block disabled={isSaving} onClick={() => onSave(false)}>
          {t("drivers.form.saveLater")}
        </Button>
        <Typography.Text type="secondary">{t("drivers.form.saveLaterHint")}</Typography.Text>
      </Flex>
    </Card>
  );
};

/** Thẻ của một nhóm giấy tờ: tên, nút thêm (khi được sửa) và nội dung. */
import { PlusOutlined } from "@ant-design/icons";
import { Button, Card, Flex } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { DriverSectionKey } from "@/constants/driverRecords";
import { useDriverAccess } from "@/hooks/drivers/useDriverAccess";
import type { OpenRecordAction } from "@/types/drivers/driverRecordAction.types";

interface RecordCardProps {
  children: ReactNode;
  extra?: ReactNode;
  /** Bảng trong thẻ thì chạm hai mép, không có lề. */
  isTable?: boolean;
  onAction: OpenRecordAction;
  section: DriverSectionKey;
}

export const RecordCard = ({ children, extra, isTable = false, onAction, section }: RecordCardProps) => {
  const { t } = useTranslation();
  const { canEditSection } = useDriverAccess();
  const add = canEditSection(section) ? (
    <Button icon={<PlusOutlined />} onClick={() => onAction({ kind: "create", section })}>
      {t(`driverProfile.add.${section}`)}
    </Button>
  ) : null;

  return (
    <Card
      className={isTable ? "table-card" : undefined}
      extra={extra || add ? <Flex align="center" gap={8} wrap>{extra}{add}</Flex> : null}
      title={t(`driverProfile.sections.${section}`)}
    >
      {children}
    </Card>
  );
};

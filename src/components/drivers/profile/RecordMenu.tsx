/** Nút "…" của một mục trong hồ sơ: xem, sửa, xem số đầy đủ, ngưng dùng, theo quyền của người đang dùng. */
import { MoreOutlined } from "@ant-design/icons";
import { Button, Dropdown, type MenuProps } from "antd";
import { useTranslation } from "react-i18next";

import type { DriverSectionKey } from "@/constants/driverRecords";
import { useDriverAccess } from "@/hooks/drivers/useDriverAccess";
import type { DriverRecordAction, OpenRecordAction } from "@/types/drivers/driverRecordAction.types";
import type { DriverRecordRow } from "@/utils/drivers/driverRecordValues";
import { isStatus } from "@/utils/status/statusMatch";

interface RecordMenuProps {
  /** Tên của mục, để trình đọc màn hình biết nút này của dòng nào. */
  name: string;
  onAction: OpenRecordAction;
  record: DriverRecordRow;
  section: DriverSectionKey;
}

const isInUse = ({ active, status }: DriverRecordRow) =>
  active === undefined ? !isStatus(status as string | undefined, "CANCELLED") : active === true;

export const RecordMenu = ({ name, onAction, record, section }: RecordMenuProps) => {
  const { t } = useTranslation();
  const { canEditSection, canViewSensitive } = useDriverAccess();
  const canEdit = canEditSection(section);
  const kinds: DriverRecordAction["kind"][] = [
    "view",
    ...(canEdit ? ["edit" as const] : []),
    ...(canViewSensitive(section) ? ["sensitive" as const] : []),
    ...(canEdit && isInUse(record) ? ["deactivate" as const] : []),
  ];
  const items: MenuProps["items"] = kinds.map((kind) => ({
    danger: kind === "deactivate",
    key: kind,
    label: t(`driverProfile.actions.${kind === "deactivate" && section === "accidents" ? "cancelAccident" : kind}`),
    onClick: () => onAction({ kind, record, section }),
  }));

  return (
    <Dropdown menu={{ items }} trigger={["click"]}>
      <Button aria-label={t("driverProfile.actions.more", { name })} icon={<MoreOutlined />} size="small" type="text" />
    </Dropdown>
  );
};

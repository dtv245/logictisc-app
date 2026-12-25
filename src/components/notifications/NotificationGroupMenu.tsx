import { BellOutlined, CarOutlined, DollarOutlined, IdcardOutlined } from "@ant-design/icons";
import { Menu, Typography } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { NotificationCenter, NotificationGroupFilter } from "@/hooks/notifications/useNotificationCenter";

const ICONS: Record<NotificationGroupFilter, ReactNode> = {
  all: <BellOutlined />,
  operations: <CarOutlined />,
  documents: <IdcardOutlined />,
  finance: <DollarOutlined />,
};

/** Lọc theo nhóm việc; số bên phải là số tin của nhóm, chỉ hiện khi đã tải được danh sách. */
export const NotificationGroupMenu = ({ center }: { center: NotificationCenter }) => {
  const { t } = useTranslation();
  return (
    <Menu
      aria-label={t("notifications.center.groupsLabel")}
      className="notification-center__groups"
      items={center.groupCounts.map(({ key, count }) => ({
        key,
        icon: ICONS[key],
        label: (
          <span className="notification-center__group">
            {t(`notifications.center.groups.${key}`)}{" "}
            {center.query.isSuccess ? <Typography.Text type="secondary">{count}</Typography.Text> : null}
          </span>
        ),
      }))}
      mode="inline"
      onClick={({ key }) => center.setGroup(key as NotificationGroupFilter)}
      selectedKeys={[center.group]}
    />
  );
};

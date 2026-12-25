/** Tab trạng thái trên thẻ bảng: mỗi tab là một giá trị `status` backend lọc được. */
import { Tabs } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { isStatus } from "@/utils/statusMatch";

const ALL = "all";

interface ResourceStatusTabsProps {
  /** Nút phụ ở góc phải hàng tab. */
  extra?: ReactNode;
  labelOf: (status: string) => string;
  onChange: (status: string | undefined) => void;
  statuses: readonly string[];
  /** Trạng thái đang lọc; bỏ trống là xem tất cả. */
  value?: string;
}

export const ResourceStatusTabs = ({
  extra,
  labelOf,
  onChange,
  statuses,
  value,
}: ResourceStatusTabsProps) => {
  const { t } = useTranslation();
  // Link cũ có thể mang `status` viết thường.
  const active = value ? statuses.find((status) => isStatus(value, status)) : ALL;

  return (
    <Tabs
      activeKey={active ?? ""}
      aria-label={t("filters.statusTabs")}
      className="resource-list-tabs"
      items={[
        { key: ALL, label: t("filters.allStatuses") },
        ...statuses.map((status) => ({ key: status, label: labelOf(status) })),
      ]}
      onChange={(key) => onChange(key === ALL ? undefined : key)}
      tabBarExtraContent={extra}
    />
  );
};

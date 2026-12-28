/** Tab trạng thái trên thẻ bảng: mỗi tab là một giá trị `status` backend lọc được. */
import { Badge, Flex, Tabs, theme } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { isStatus } from "@/utils/status/statusMatch";

const ALL = "all";

interface ResourceStatusTabsProps {
  /** Tên tab đầu, mặc định là "Tất cả". */
  allLabel?: string;
  /** Số bản ghi của từng tab, `all` là tab đầu; tab không có số thì không ghi gì. */
  counts?: Readonly<Record<string, number>>;
  /** Nút phụ ở góc phải hàng tab. */
  extra?: ReactNode;
  /** Tên của hàng tab cho trình đọc màn hình, khi tab không phải trạng thái. */
  label?: string;
  labelOf: (status: string) => string;
  onChange: (status: string | undefined) => void;
  statuses: readonly string[];
  /** Trạng thái đang lọc; bỏ trống là xem tất cả. */
  value?: string;
}

export const ResourceStatusTabs = ({
  allLabel,
  counts,
  extra,
  label,
  labelOf,
  onChange,
  statuses,
  value,
}: ResourceStatusTabsProps) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  // Link cũ có thể mang `status` viết thường.
  const active = value ? statuses.find((status) => isStatus(value, status)) : ALL;

  const tabLabel = (key: string, label: string) =>
    counts?.[key] === undefined ? label : (
      <Flex align="center" gap={8}>
        {label}
        <Badge
          count={counts[key]}
          overflowCount={999}
          showZero
          size="small"
          style={
            key === active
              ? { background: token.colorPrimary }
              : { background: token.colorFillSecondary, color: token.colorTextSecondary }
          }
        />
      </Flex>
    );

  return (
    <Tabs
      activeKey={active ?? ""}
      aria-label={label ?? t("filters.statusTabs")}
      className="resource-list-tabs"
      items={[
        { key: ALL, label: tabLabel(ALL, allLabel ?? t("filters.allStatuses")) },
        ...statuses.map((status) => ({ key: status, label: tabLabel(status, labelOf(status)) })),
      ]}
      onChange={(key) => onChange(key === ALL ? undefined : key)}
      tabBarExtraContent={extra}
    />
  );
};

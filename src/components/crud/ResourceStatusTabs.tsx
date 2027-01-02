/** Tab trạng thái: nằm trên thanh ngữ cảnh của danh sách (`inHeader`), hoặc trên thẻ bảng. */
import { Badge, Flex, Tabs, theme } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { PageTabs } from "@/components/ui/PageTabs";
import { isStatus } from "@/utils/status/statusMatch";

const ALL = "all";

interface ResourceStatusTabsProps {
  /** Tên tab đầu, mặc định là "Tất cả". */
  allLabel?: string;
  /** Số bản ghi của từng tab, `all` là tab đầu; tab không có số thì không ghi gì. */
  counts?: Readonly<Record<string, number>>;
  /** Nút phụ ở góc phải hàng tab (khi vẽ trong thẻ bảng). */
  extra?: ReactNode;
  /** Dựng dạng viên trên thanh ngữ cảnh 56px (`PageTabs`), tự gom tab thừa vào nút "...". */
  inHeader?: boolean;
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
  inHeader = false,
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
  const ariaLabel = label ?? t("filters.statusTabs");
  const handleChange = (key: string) => onChange(key === ALL ? undefined : key);

  if (inHeader) {
    return (
      <PageTabs
        activeKey={active ?? ""}
        items={[
          { count: counts?.[ALL], key: ALL, label: allLabel ?? t("filters.allStatuses") },
          ...statuses.map((status) => ({
            count: counts?.[status],
            key: status,
            label: labelOf(status),
          })),
        ]}
        label={ariaLabel}
        onChange={handleChange}
      />
    );
  }

  const tabLabel = (key: string, text: string) =>
    counts?.[key] === undefined ? text : (
      <Flex align="center" gap={8}>
        {text}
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
      aria-label={ariaLabel}
      className="resource-list-tabs"
      items={[
        { key: ALL, label: tabLabel(ALL, allLabel ?? t("filters.allStatuses")) },
        ...statuses.map((status) => ({ key: status, label: tabLabel(status, labelOf(status)) })),
      ]}
      onChange={handleChange}
      tabBarExtraContent={extra}
    />
  );
};

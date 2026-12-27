/** Dải chip bộ lọc đang áp dụng; ẩn khi không có bộ lọc nào. */
import { CloseOutlined } from "@ant-design/icons";
import { useOne } from "@refinedev/core";
import { Button, Tag, Tooltip } from "antd";
import { useTranslation } from "react-i18next";

import { filterOptionLabel } from "@/lib/crud/filterOptionLabel";
import type { ResourceFilterControl } from "@/lib/crud/resourceFilterControls";
import type { RelationRecord } from "@/types/crud/resourceForm.types";
import { relationLabel } from "@/utils/forms/relationLabels";

interface FilterChipProps {
  label: string;
  onClear: () => void;
  text: string;
}

const FilterChip = ({ label, onClear, text }: FilterChipProps) => {
  const { t } = useTranslation();
  return (
    <Tooltip title={`${label}: ${text}`}>
      <Tag
        className="resource-list-toolbar__chip"
        closable
        closeIcon={<CloseOutlined aria-label={t("actions.delete")} />}
        onClose={(event) => {
          event.preventDefault();
          onClear();
        }}
      >
        <span className="resource-list-toolbar__chip-key">{label}:</span>
        <span className="resource-list-toolbar__chip-value">{text}</span>
      </Tag>
    </Tooltip>
  );
};

/** Bộ lọc theo bản ghi khác (xe, khách hàng): đổi id thành tên. */
const RelationChip = ({ id, resource, ...props }: Omit<FilterChipProps, "text"> & { id: string; resource: string }) => {
  const { data } = useOne<RelationRecord>({ errorNotification: false, id, resource });
  return <FilterChip {...props} text={data ? relationLabel(data.data) : "…"} />;
};

interface ResourceFilterChipsProps {
  searchControl: ResourceFilterControl | undefined;
  /** Các bộ lọc trừ ô tìm kiếm. */
  otherControls: readonly ResourceFilterControl[];
  filterValues: Readonly<Record<string, string | undefined>>;
  onFilterChange: (field: string, value: string | undefined) => void;
  onFilterReset: () => void;
}

export const ResourceFilterChips = ({
  searchControl,
  otherControls,
  filterValues,
  onFilterChange,
  onFilterReset,
}: ResourceFilterChipsProps) => {
  const { i18n, t } = useTranslation();
  const active = [...(searchControl ? [searchControl] : []), ...otherControls].flatMap((control) => {
    const value = filterValues[control.field]?.trim();
    return value ? [{ control, value }] : [];
  });
  if (active.length === 0) return null;

  return (
    <div className="resource-list-toolbar__chips-bar">
      <span className="resource-list-toolbar__chips-label">{t("filters.activeFilters")}</span>
      <div className="resource-list-toolbar__chips-list">
        {active.map(({ control, value }) => {
          const { field, kind, labelKey, relationResource } = control;
          const props = { label: t(labelKey), onClear: () => onFilterChange(field, undefined) };
          if (kind === "relation" && relationResource) {
            return <RelationChip {...props} id={value} key={field} resource={relationResource} />;
          }
          const text = { search: `"${value}"`, select: filterOptionLabel(i18n, control, value) }[kind as string] ?? value;
          return <FilterChip {...props} key={field} text={text} />;
        })}
        <Button
          aria-label={t("filters.clear")}
          className="resource-list-toolbar__clear-all"
          onClick={onFilterReset}
          size="small"
          type="link"
        >
          {t("filters.clear")}
        </Button>
      </div>
    </div>
  );
};

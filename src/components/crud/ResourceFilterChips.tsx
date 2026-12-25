import { CloseOutlined } from "@ant-design/icons";
import { Button, Tag, Tooltip } from "antd";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import type { ResourceFilterControl } from "@/lib/crud/resourceFilterControls";
import { translateOptional } from "@/locales";

interface ResourceFilterChipsProps {
  searchControl: ResourceFilterControl | undefined;
  /** Các bộ lọc trừ ô tìm kiếm. */
  otherControls: readonly ResourceFilterControl[];
  filterValues: Readonly<Record<string, string | undefined>>;
  onFilterChange: (field: string, value: string | undefined) => void;
  onFilterReset: () => void;
}

/** Dải chip bộ lọc đang áp dụng; ẩn khi không có bộ lọc nào. */
export const ResourceFilterChips = ({
  searchControl,
  otherControls,
  filterValues,
  onFilterChange,
  onFilterReset,
}: ResourceFilterChipsProps) => {
  const { i18n, t } = useTranslation();

  // Tính toán danh sách chip lọc đang áp dụng
  const activeChips = useMemo(() => {
    const chips: Array<{
      field: string;
      label: string;
      displayValue: string;
    }> = [];

    // Chip tìm kiếm
    if (searchControl && filterValues[searchControl.field]) {
      const val = filterValues[searchControl.field];
      if (val && val.trim() !== "") {
        chips.push({
          field: searchControl.field,
          label: t(searchControl.labelKey, { defaultValue: t("filters.search") }),
          displayValue: `"${val}"`,
        });
      }
    }

    // Các chip lọc khác
    for (const control of otherControls) {
      const val = filterValues[control.field];
      if (val !== undefined && val !== "") {
        let displayValue = val;
        if (control.kind === "select") {
          displayValue = translateOptional(i18n, (key) => t(key), `forms.options.${val}`, val);
        }
        chips.push({
          field: control.field,
          label: t(control.labelKey),
          displayValue,
        });
      }
    }

    return chips;
  }, [searchControl, filterValues, otherControls, t, i18n]);

  if (activeChips.length === 0) return null;

  return (
    <div className="resource-list-toolbar__chips-bar">
      <span className="resource-list-toolbar__chips-label">
        {t("filters.activeFilters", { defaultValue: "Đang lọc:" })}
      </span>
      <div className="resource-list-toolbar__chips-list">
        {activeChips.map((chip) => (
          <Tooltip key={chip.field} title={`${chip.label}: ${chip.displayValue}`}>
            <Tag
              className="resource-list-toolbar__chip"
              closable
              closeIcon={<CloseOutlined aria-label={t("actions.delete")} />}
              onClose={(e) => {
                e.preventDefault();
                onFilterChange(chip.field, undefined);
              }}
            >
              <span className="resource-list-toolbar__chip-key">{chip.label}:</span>
              <span className="resource-list-toolbar__chip-value">{chip.displayValue}</span>
            </Tag>
          </Tooltip>
        ))}

        {/* Nút Xoá tất cả bộ lọc */}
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

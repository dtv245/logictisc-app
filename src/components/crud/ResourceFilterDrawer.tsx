import { CloseOutlined, FilterOutlined } from "@ant-design/icons";
import { Button, Drawer, Select, Space, Tag } from "antd";
import { useCallback, type Dispatch, type SetStateAction } from "react";
import { useTranslation } from "react-i18next";

import { SearchField } from "@/components/crud/SearchField";
import { EntityPicker } from "@/components/forms/EntityPicker";
import { filterOptionLabel } from "@/lib/crud/filterOptionLabel";
import type { ResourceFilterControl } from "@/lib/crud/resourceFilterControls";
import { relationLabel } from "@/utils/forms/relationLabels";

interface ResourceFilterDrawerProps {
  /** Các bộ lọc trừ ô tìm kiếm. */
  otherControls: readonly ResourceFilterControl[];
  /** Số bộ lọc đang áp dụng, hiện trên tiêu đề. */
  activeOtherCount: number;
  /** Giá trị đang chọn dở, chỉ áp dụng khi bấm nút Áp dụng. */
  drawerDraftValues: Record<string, string | undefined>;
  setDrawerDraftValues: Dispatch<SetStateAction<Record<string, string | undefined>>>;
  open: boolean;
  handleDrawerApply: () => void;
  handleDrawerClose: () => void;
  handleDrawerReset: () => void;
}

/** Ngăn kéo bộ lọc trên màn hình nhỏ. */
export const ResourceFilterDrawer = ({
  otherControls,
  activeOtherCount,
  drawerDraftValues,
  setDrawerDraftValues,
  open,
  handleDrawerApply,
  handleDrawerClose,
  handleDrawerReset,
}: ResourceFilterDrawerProps) => {
  const { i18n, t } = useTranslation();

  // Render các control lọc dạng dọc bên trong Drawer Mobile
  const renderDrawerFilterControls = useCallback(() => {
    return otherControls.map((control) => {
      const label = t(control.labelKey);
      const currentValue = drawerDraftValues[control.field];

      if (control.kind === "text") {
        return (
          <div key={control.field} style={{ width: "100%" }}>
            <div style={{ marginBottom: 6, fontSize: 13, fontWeight: 500 }}>
              {label}
            </div>
            <SearchField
              control={control}
              onChange={(next) =>
                setDrawerDraftValues((prev) => ({
                  ...prev,
                  [control.field]: next,
                }))
              }
              value={currentValue}
            />
          </div>
        );
      }

      if (control.kind === "select") {
        return (
          <div key={control.field} style={{ width: "100%" }}>
            <div style={{ marginBottom: 6, fontSize: 13, fontWeight: 500 }}>
              {label}
            </div>
            <Select
              allowClear
              aria-label={label}
              onChange={(next: string | undefined) =>
                setDrawerDraftValues((prev) => ({
                  ...prev,
                  [control.field]: next,
                }))
              }
              options={(control.options ?? []).map((option) => ({
                label: filterOptionLabel(i18n, control, option),
                value: option,
              }))}
              placeholder={label}
              style={{ width: "100%" }}
              value={currentValue}
            />
          </div>
        );
      }

      return (
        <div key={control.field} style={{ width: "100%" }}>
          <div style={{ marginBottom: 6, fontSize: 13, fontWeight: 500 }}>
            {label}
          </div>
          <EntityPicker
            infiniteScroll
            labelFormat={relationLabel}
            onChange={(next) =>
              setDrawerDraftValues((prev) => ({
                ...prev,
                [control.field]: next,
              }))
            }
            placeholder={label}
            resource={control.relationResource ?? ""}
            value={currentValue}
          />
        </div>
      );
    });
  }, [otherControls, drawerDraftValues, setDrawerDraftValues, t, i18n]);

  return (
    <Drawer
      className="resource-list-toolbar__drawer"
      destroyOnClose
      extra={
        <Button
          aria-label={t("actions.close", { defaultValue: "Đóng" })}
          icon={<CloseOutlined />}
          onClick={handleDrawerClose}
          type="text"
        />
      }
      footer={
        <div className="resource-list-toolbar__drawer-footer">
          <Button
            className="resource-list-toolbar__drawer-reset-btn"
            disabled={activeOtherCount === 0 && Object.values(drawerDraftValues).every((v) => !v)}
            onClick={handleDrawerReset}
          >
            {t("filters.clear", { defaultValue: "Xóa bộ lọc" })}
          </Button>
          <Button
            className="resource-list-toolbar__drawer-apply-btn"
            onClick={handleDrawerApply}
            type="primary"
          >
            {t("filters.apply", { defaultValue: "Áp dụng" })}
          </Button>
        </div>
      }
      onClose={handleDrawerClose}
      open={open}
      placement="bottom"
      styles={{
        body: { padding: "16px 20px" },
        footer: { padding: "12px 16px" },
      }}
      title={
        <Space align="center" size={8}>
          <FilterOutlined />
          <span>{t("filters.filterButton", { defaultValue: "Bộ lọc" })}</span>
          {activeOtherCount > 0 ? (
            <Tag color="blue">{activeOtherCount}</Tag>
          ) : null}
        </Space>
      }
    >
      <Space direction="vertical" size={16} style={{ width: "100%" }}>
        {renderDrawerFilterControls()}
      </Space>
    </Drawer>
  );
};

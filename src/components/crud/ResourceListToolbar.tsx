/** Thẻ lọc của trang danh sách: ô tìm, các bộ lọc và nút đặt lại. Đổi giá trị là lọc ngay. */
import {
  Badge,
  Button,
  Grid,
  Input,
  Select,
  Tooltip,
  type InputRef,
} from "antd";
import { ListFilter, Search } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";

import { useDebouncedSearch } from "@/hooks/ui/useDebouncedSearch";
import { EntityPicker } from "@/components/forms/EntityPicker";
import { filterOptionLabel } from "@/lib/crud/filterOptionLabel";
import type { ResourceFilterControl } from "@/lib/crud/resourceFilterControls";
import { relationLabel } from "@/utils/forms/relationLabels";
import { ResourceFilterChips } from "@/components/crud/ResourceFilterChips";
import { ResourceFilterDrawer } from "@/components/crud/ResourceFilterDrawer";
import { SearchField } from "@/components/crud/SearchField";

export interface ResourceListToolbarProps {
  /** Nằm trong thẻ bảng (một hàng gọn 32px, không tạo khung thẻ riêng). */
  embedded?: boolean;
  /** Nút bổ sung nằm ở mép phải thanh lọc (ví dụ nút Tải lại). */
  extra?: ReactNode;
  /** Mã định danh resource (ví dụ "trucks", "loads"). */
  resource: string;
  /** Cấu hình các bộ lọc của resource. */
  controls: readonly ResourceFilterControl[];
  /** Giá trị bộ lọc đang áp dụng. */
  filterValues: Readonly<Record<string, string | undefined>>;
  /** Callback cập nhật một trường lọc. */
  onFilterChange: (field: string, value: string | undefined) => void;
  /** Áp dụng nhiều bộ lọc một lượt (ngăn lọc trên điện thoại). */
  onFiltersApply: (changes: Readonly<Record<string, string | undefined>>) => void;
  /** Callback xoá toàn bộ bộ lọc. */
  onFilterReset: () => void;
}

export const ResourceListToolbar = ({
  embedded = false,
  extra,
  resource,
  controls,
  filterValues,
  onFilterChange,
  onFiltersApply,
  onFilterReset,
}: ResourceListToolbarProps) => {
  const { i18n, t } = useTranslation();
  const screens = Grid.useBreakpoint();
  // Dưới md (768px) được coi là mobile / tablet hẹp
  const isMobile = screens.md === false;

  const fieldIdPrefix = useId();
  const searchInputRef = useRef<InputRef>(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Tách control tìm kiếm và các control lọc khác
  const searchControl = useMemo(
    () => controls.find((c) => c.kind === "search" || c.field === "search"),
    [controls],
  );
  const otherControls = useMemo(
    () => controls.filter((c) => c.kind !== "search" && c.field !== "search"),
    [controls],
  );

  // Giá trị ô tìm kiếm hiện tại từ URL / Refine
  const appliedSearch = searchControl ? (filterValues[searchControl.field] ?? "") : "";
  const [draftSearch, setDraftSearch] = useState(appliedSearch);
  const debouncedSearch = useDebouncedSearch(draftSearch, 300);

  // Đồng bộ draft khi cha đổi appliedSearch (khi xoá chip hoặc back/forward URL)
  const [lastAppliedSearch, setLastAppliedSearch] = useState(appliedSearch);
  if (appliedSearch !== lastAppliedSearch) {
    setLastAppliedSearch(appliedSearch);
    setDraftSearch(appliedSearch);
  }

  const appliedSearchRef = useRef(appliedSearch);
  useEffect(() => {
    appliedSearchRef.current = appliedSearch;
  }, [appliedSearch]);

  const onFilterChangeRef = useRef(onFilterChange);
  useEffect(() => {
    onFilterChangeRef.current = onFilterChange;
  }, [onFilterChange]);

  // Đẩy giá trị tìm kiếm sau khi hết 300ms debounce
  useEffect(() => {
    if (!searchControl) return;
    if (debouncedSearch === appliedSearchRef.current) return;
    onFilterChangeRef.current(
      searchControl.field,
      debouncedSearch === "" ? undefined : debouncedSearch,
    );
  }, [debouncedSearch, searchControl]);

  // Phím tắt "/": Focus ô tìm kiếm khi không ở trong ô nhập liệu khác
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const activeElement = document.activeElement;
        const isInputField =
          activeElement instanceof HTMLInputElement ||
          activeElement instanceof HTMLTextAreaElement ||
          activeElement?.getAttribute("contenteditable") === "true";

        if (!isInputField) {
          event.preventDefault();
          searchInputRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Số lượng bộ lọc non-search đang active (để hiện badge trên nút Mobile Filter)
  const activeOtherCount = useMemo(() => {
    return otherControls.filter((c) => {
      const val = filterValues[c.field];
      return val !== undefined && val !== "";
    }).length;
  }, [otherControls, filterValues]);

  // Tính cả tab trạng thái (nằm ngoài thẻ này), vì đặt lại là bỏ hết mọi bộ lọc.
  const hasActiveFilter = Object.values(filterValues).some(Boolean);

  // State tạm thời cho bộ lọc bên trong Drawer trên mobile
  const [drawerDraftValues, setDrawerDraftValues] = useState<
    Record<string, string | undefined>
  >({});

  const handleOpenMobileFilter = useCallback(() => {
    setDrawerDraftValues({ ...filterValues });
    setMobileFilterOpen(true);
  }, [filterValues]);

  const handleDrawerClose = useCallback(() => {
    setDrawerDraftValues({ ...filterValues });
    setMobileFilterOpen(false);
  }, [filterValues]);

  const handleDrawerApply = useCallback(() => {
    const changes = otherControls
      .filter(({ field }) => drawerDraftValues[field] !== filterValues[field])
      .map(({ field }) => [field, drawerDraftValues[field]] as const);
    if (changes.length > 0) onFiltersApply(Object.fromEntries(changes));
    setMobileFilterOpen(false);
  }, [drawerDraftValues, filterValues, onFiltersApply, otherControls]);

  const handleDrawerReset = useCallback(() => {
    setDrawerDraftValues({});
    onFilterReset();
    setMobileFilterOpen(false);
  }, [onFilterReset]);

  const fieldId = (field: string) => `${fieldIdPrefix}-${field}`;

  const renderControl = (control: ResourceFilterControl) => {
    const id = fieldId(control.field);
    const value = filterValues[control.field];
    const label = t(control.labelKey);

    // Filter văn bản (`status`, `countryCode`…) không phải quan hệ. Dựng `EntityPicker` cho
    // chúng sẽ gọi `getList` với `resource=""` và data provider ném `RESOURCE_NOT_CONFIGURED`.
    if (control.kind === "text") {
      return (
        <SearchField
          control={control}
          id={id}
          onChange={(next) => onFilterChange(control.field, next)}
          size="small"
          value={value}
        />
      );
    }

    if (control.kind === "select") {
      return (
        <Select
          allowClear
          id={id}
          onChange={(next: string | undefined) => onFilterChange(control.field, next)}
          options={(control.options ?? []).map((option) => ({
            label: filterOptionLabel(i18n, control, option),
            value: option,
          }))}
          placeholder={embedded ? label : t("filters.allStatuses")}
          size="small"
          value={value}
        />
      );
    }

    return (
      <EntityPicker
        id={id}
        infiniteScroll
        labelFormat={relationLabel}
        onChange={(next) => onFilterChange(control.field, next)}
        placeholder={embedded ? label : t("filters.allStatuses")}
        resource={control.relationResource ?? ""}
        size="small"
        value={value}
      />
    );
  };

  return (
    <div
      aria-label={t("filters.ariaLabel")}
      className={embedded ? "resource-list-toolbar resource-list-toolbar--embedded" : "resource-list-toolbar"}
      data-resource={resource}
      role="group"
    >
      <div className="resource-list-toolbar__main">
        {searchControl ? (
          <div className="resource-list-toolbar__field resource-list-toolbar__field--search">
            <label
              className="resource-list-toolbar__label"
              htmlFor={fieldId(searchControl.field)}
            >
              {t(searchControl.labelKey)}
            </label>
            <Input
              allowClear
              id={fieldId(searchControl.field)}
              onChange={(e) => setDraftSearch(e.target.value)}
              placeholder={t(searchControl.placeholderKey ?? "filters.searchPlaceholder")}
              prefix={<Search aria-hidden className="resource-list-toolbar__search-icon" />}
              ref={searchInputRef}
              size="small"
              suffix={
                !draftSearch && !isMobile ? (
                  <Tooltip title={t("filters.shortcutSearch")}>
                    <kbd className="resource-list-toolbar__kbd">/</kbd>
                  </Tooltip>
                ) : undefined
              }
              value={draftSearch}
            />
          </div>
        ) : null}

        {otherControls.map((control) => (
          <div
            className="resource-list-toolbar__field resource-list-toolbar__field--wide-only"
            key={control.field}
          >
            <label
              className="resource-list-toolbar__label"
              htmlFor={fieldId(control.field)}
            >
              {t(control.labelKey)}
            </label>
            {renderControl(control)}
          </div>
        ))}

        <div className="resource-list-toolbar__trailing">
          <Button
            className="resource-list-toolbar__reset"
            disabled={!hasActiveFilter}
            onClick={onFilterReset}
            size="small"
          >
            {t("filters.reset")}
          </Button>
          {extra}
        </div>

        {/* Màn hẹp: các bộ lọc nằm trong ngăn kéo. */}
        {otherControls.length > 0 ? (
          <Badge
            className="resource-list-toolbar__filter-badge-mobile"
            count={activeOtherCount}
            offset={[-2, 2]}
            size="small"
          >
            <Button
              className="resource-list-toolbar__filter-btn"
              icon={<ListFilter aria-hidden />}
              onClick={handleOpenMobileFilter}
            >
              {t("filters.filterButton")}
            </Button>
          </Badge>
        ) : null}
      </div>

      {/* Màn hẹp giấu bộ lọc trong ngăn kéo nên cần dải chip báo đang lọc gì. */}
      <ResourceFilterChips
        filterValues={filterValues}
        onFilterChange={onFilterChange}
        onFilterReset={onFilterReset}
        otherControls={otherControls}
        searchControl={searchControl}
      />

      {otherControls.length > 0 ? (
        <ResourceFilterDrawer
          activeOtherCount={activeOtherCount}
          drawerDraftValues={drawerDraftValues}
          handleDrawerApply={handleDrawerApply}
          handleDrawerClose={handleDrawerClose}
          handleDrawerReset={handleDrawerReset}
          open={mobileFilterOpen}
          otherControls={otherControls}
          setDrawerDraftValues={setDrawerDraftValues}
        />
      ) : null}
    </div>
  );
};

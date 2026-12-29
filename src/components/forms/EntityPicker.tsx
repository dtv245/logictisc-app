/**
 * EntityPicker
 *
 * Ô chọn một bản ghi quan hệ (khách hàng, xe, tài xế…) có tìm kiếm phía server.
 *
 * Danh mục có thể lên tới hàng nghìn bản ghi nên **không** tải hết về client:
 * antd `Select` bật `showSearch` + `filterOption={false}` để việc lọc do server
 * làm, và Refine `useSelect` tự gắn `search` vào query. `debounce: 300` chặn
 * request theo từng phím gõ.
 *
 * Hai chế độ nạp dữ liệu:
 *
 * - Mặc định (`infiniteScroll` tắt): `useSelect` của Refine giữ **một** trang
 *   (tối đa 50 bản ghi). Đủ cho danh mục nhỏ như bến bãi, loại xe.
 * - `infiniteScroll`: cuộn xuống đáy dropdown thì nạp thêm trang kế tiếp. Dùng cho
 *   resource lớn như `loads`, nơi bản ghi cần chọn thường nằm ngoài 50 dòng đầu.
 *   Chế độ này vẫn gửi tìm kiếm lên server và vẫn dựng nhãn cho giá trị đang chọn
 *   bằng `useOne`, nên form sửa không hiện id thô.
 *
 * Component này cố tình **không** nhận `ResourceFormField`: nó là component dùng
 * chung, không nên biết đến hình dạng khai báo form. Call site truyền thẳng
 * `resource` và cách hiển thị nhãn.
 */
import { useSelect } from "@refinedev/antd";
import { useOne, type BaseRecord } from "@refinedev/core";
import { Select, Spin, Typography, type SelectProps } from "antd";
import { useCallback, useMemo, useState, type UIEvent } from "react";
import { useTranslation } from "react-i18next";

import { useDebouncedSearch } from "@/hooks/ui/useDebouncedSearch";
import { useInfiniteRelationOptions } from "@/hooks/crud/useInfiniteRelationOptions";
import { orderByPreference } from "@/utils/crud/recentSelections";
import type { RelationRecord } from "@/types/crud/resourceForm.types";

export interface EntityPickerProps {
  id?: string;
  disabled?: boolean;
  /** Trả về nhãn hiển thị cho một bản ghi; bỏ trống thì dùng `labelField`. */
  labelFormat?: (record: RelationRecord) => string | undefined;
  /** C-11: dòng phụ phân biệt (mã, biển số, trạng thái, tải trọng). */
  subLabelFormat?: (record: RelationRecord) => string | undefined;
  /** C-11: trả về chuỗi lý do hoặc `true` nếu bản ghi không chọn được (hiển thị mờ kèm lý do). */
  optionDisabled?: (record: RelationRecord) => string | boolean | undefined;
  /** Field dùng làm nhãn khi không có `labelFormat`. Mặc định `name`. */
  labelField?: string;
  /**
   * Dùng khi điều khiển từ ngoài (FilterBar). Bỏ trống thì `useSelect` tự quản state,
   * đúng cho trường hợp nằm trong `Form.Item`.
   */
  onChange?: (value: string | undefined) => void;
  placeholder?: string;
  /** Bỏ trống thì cho phép xoá lựa chọn. */
  required?: boolean;
  /** Tên resource của Refine, ví dụ `customers`. */
  resource: string;
  /** Cỡ ô chọn (mặc định 40px theo theme, truyền `small` cho thanh lọc 32px). */
  size?: SelectProps["size"];
  value?: string | null;
  /** Danh sách các ID giá trị cần loại trừ khỏi options (ví dụ tài xế chính đã chọn) */
  excludeValues?: readonly (string | number)[];
  /** Số bản ghi mỗi trang; luôn giới hạn tối đa 50. */
  pageSize?: number;
  /**
   * ID cần ưu tiên lên đầu (ví dụ bến bãi dùng gần đây). Chỉ sắp xếp trong
   * trang hiện tại của dropdown; không tải thêm bản ghi ngoài trang.
   */
  preferredValues?: readonly string[];
  /**
   * Nạp thêm option khi cuộn tới đáy dropdown. Bật cho resource có nhiều bản ghi
   * (loads); để tắt ở danh mục nhỏ để giữ hành vi một trang của `useSelect`.
   */
  infiniteScroll?: boolean;
}

interface PickerOption {
  disabled?: boolean;
  disabledReason?: string;
  label: string;
  subLabel?: string;
  value: string;
}

const normalizePickerValue = (value: string | null | undefined): string | undefined => {
  if (value === undefined || value === null) return undefined;
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const resolveLabel = (
  record: BaseRecord,
  labelField?: string,
  labelFormat?: (record: RelationRecord) => string | undefined,
): string =>
  (labelFormat ? labelFormat(record as RelationRecord) : undefined) ??
  String(record[labelField ?? "name"] ?? record.id ?? "");

const toOption = (
  record: BaseRecord,
  labelField?: string,
  labelFormat?: (record: RelationRecord) => string | undefined,
  subLabelFormat?: (record: RelationRecord) => string | undefined,
  optionDisabled?: (record: RelationRecord) => string | boolean | undefined,
): PickerOption => {
  const relation = record as RelationRecord;
  const disabledResult = optionDisabled?.(relation);
  const disabled = Boolean(disabledResult);
  const disabledReason = typeof disabledResult === "string" && disabledResult.trim() ? disabledResult.trim() : undefined;
  const subLabel = subLabelFormat?.(relation)?.trim() || undefined;
  return {
    label: resolveLabel(record, labelField, labelFormat),
    value: String(record.id ?? ""),
    ...(subLabel ? { subLabel } : {}),
    ...(disabled ? { disabled: true } : {}),
    ...(disabledReason ? { disabledReason } : {}),
  };
};

const renderPickerOption: SelectProps<string, PickerOption>["optionRender"] = (option) => {
  const data = option.data;
  const detail = [data.subLabel, data.disabledReason].filter(Boolean).join(" · ");
  if (!detail) return option.label;
  return (
    <div style={{ lineHeight: 1.35 }}>
      <div>{option.label}</div>
      <Typography.Text style={{ display: "block", fontSize: 12 }} type="secondary">
        {detail}
      </Typography.Text>
    </div>
  );
};

const applyOptionFilters = (
  options: PickerOption[] | undefined,
  excludeValues?: readonly (string | number)[],
  preferredValues?: readonly string[],
): PickerOption[] | undefined => {
  const filtered =
    excludeValues && excludeValues.length > 0
      ? options?.filter(
          (opt) => !excludeValues.map(String).includes(String(opt.value)),
        )
      : options;
  return preferredValues && preferredValues.length > 0 && filtered
    ? orderByPreference(filtered, preferredValues, (option) => String(option.value ?? ""))
    : filtered;
};

export function EntityPicker(props: EntityPickerProps) {
  return props.infiniteScroll ? (
    <InfiniteEntityPicker {...props} />
  ) : (
    <PagedEntityPicker {...props} />
  );
}

function PagedEntityPicker({
  id,
  disabled,
  excludeValues,
  labelField,
  labelFormat,
  onChange,
  optionDisabled,
  pageSize,
  placeholder,
  preferredValues,
  required,
  resource,
  size,
  subLabelFormat,
  value,
}: EntityPickerProps) {
  const normalizedValue = normalizePickerValue(value);
  const safePageSize = Math.min(50, Math.max(1, Math.trunc(pageSize ?? 50)));
  const { query, selectProps } = useSelect<BaseRecord>({
    resource,
    optionLabel: (item: BaseRecord) => resolveLabel(item, labelField, labelFormat),
    optionValue: (item: BaseRecord) => String(item.id ?? ""),
    debounce: 300,
    pagination: { pageSize: safePageSize },
    onSearch: (value) => [
      {
        field: "search",
        operator: "contains",
        value,
      },
    ],
    // Chỉ truyền khi có giá trị: `defaultValue` khiến Refine nạp bản ghi theo id để
    // dựng nhãn, nhờ đó filter khôi phục từ URL hiện tên thay vì id thô.
    ...(normalizedValue === undefined ? {} : { defaultValue: normalizedValue }),
  });

  const recordsById = useMemo(() => {
    const map = new Map<string, BaseRecord>();
    for (const item of query?.data?.data ?? []) {
      map.set(String(item.id ?? ""), item);
    }
    return map;
  }, [query?.data?.data]);

  const enrichedOptions = useMemo(() => {
    const base = selectProps.options as PickerOption[] | undefined;
    if (!base || (!subLabelFormat && !optionDisabled)) return base;
    return base.map((opt) => {
      const record = recordsById.get(String(opt.value));
      return record ? toOption(record, labelField, labelFormat, subLabelFormat, optionDisabled) : opt;
    });
  }, [labelField, labelFormat, optionDisabled, recordsById, selectProps.options, subLabelFormat]);

  const options = applyOptionFilters(
    enrichedOptions,
    excludeValues,
    preferredValues,
  );

  const hasRichOptions = Boolean(subLabelFormat || optionDisabled);

  return (
    <Select<string, PickerOption>
      // `useSelect` khai `selectProps.value` là **option object**, nhưng `optionValue`
      // ở trên khiến giá trị thật khi chạy là id dạng chuỗi. Ép kiểu tại đúng chỗ này
      // thay vì để kiểu sai lan ra props của component.
      {...(selectProps as SelectProps<string, PickerOption>)}
      id={id}
      options={options}
      {...(hasRichOptions ? { optionLabelProp: "label", optionRender: renderPickerOption } : {})}
      {...(value === undefined ? {} : { value: normalizedValue })}
      {...(onChange === undefined ? {} : { onChange })}
      allowClear={!required}
      disabled={disabled}
      filterOption={false}
      placeholder={placeholder}
      showSearch
      size={size}
      style={{ width: "100%" }}
    />
  );
}

function InfiniteEntityPicker({
  id,
  disabled,
  excludeValues,
  labelField,
  labelFormat,
  onChange,
  optionDisabled,
  pageSize,
  placeholder,
  preferredValues,
  required,
  resource,
  size,
  subLabelFormat,
  value,
}: EntityPickerProps) {
  const { t } = useTranslation();
  const safePageSize = Math.min(50, Math.max(1, Math.trunc(pageSize ?? 50)));
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedSearch(searchInput.trim(), 300);
  const relation = useInfiniteRelationOptions({
    resource,
    pageSize: safePageSize,
    search,
  });

  const fetchedOptions = useMemo(
    () => relation.options.map((record) => toOption(record, labelField, labelFormat, subLabelFormat, optionDisabled)),
    [relation.options, labelField, labelFormat, optionDisabled, subLabelFormat],
  );

  const hasResource = resource.trim().length > 0;
  const normalizedValue = normalizePickerValue(value);
  const isMissing = hasResource && normalizedValue !== undefined &&
    !fetchedOptions.some((option) => option.value === normalizedValue);

  // Giá trị đang chọn có thể nằm ngoài trang đầu (form sửa, filter khôi phục từ
  // URL). Nạp riêng bản ghi đó để nhãn vẫn đúng thay vì hiển thị id thô.
  const selected = useOne<BaseRecord>({
    resource,
    id: normalizedValue ?? "",
    queryOptions: { enabled: isMissing, staleTime: 60_000 },
  });
  const selectedRecord = selected.data?.data;
  const options = useMemo(() => {
    const merged = [...fetchedOptions];
    if (isMissing && selectedRecord) {
      merged.unshift(toOption(selectedRecord, labelField, labelFormat, subLabelFormat, optionDisabled));
    }
    return applyOptionFilters(merged, excludeValues, preferredValues) ?? [];
  }, [excludeValues, fetchedOptions, isMissing, labelField, labelFormat, optionDisabled, preferredValues, selectedRecord, subLabelFormat]);

  const { fetchNextPage, hasNextPage, isFetchingNextPage } = relation;
  const handlePopupScroll = useCallback(
    (event: UIEvent<HTMLDivElement>) => {
      const list = event.currentTarget;
      const remaining = list.scrollHeight - list.scrollTop - list.clientHeight;
      if (remaining <= 48 && hasNextPage && !isFetchingNextPage) {
        void fetchNextPage();
      }
    },
    [fetchNextPage, hasNextPage, isFetchingNextPage],
  );

  const handleChange = useCallback(
    (next: string | undefined) => onChange?.(next),
    [onChange],
  );

  const hasRichOptions = Boolean(subLabelFormat || optionDisabled);

  return (
    <Select<string, PickerOption>
      id={id}
      allowClear={!required}
      disabled={disabled}
      filterOption={false}
      loading={relation.isLoading || relation.isFetchingNextPage}
      notFoundContent={
        relation.isLoading
          ? <Spin size="small" />
          : relation.isError
            ? t("common.error")
            : undefined
      }
      onChange={handleChange}
      onClear={() => setSearchInput("")}
      onPopupScroll={handlePopupScroll}
      onSearch={setSearchInput}
      options={options}
      {...(hasRichOptions ? { optionLabelProp: "label", optionRender: renderPickerOption } : {})}
      placeholder={placeholder}
      showSearch
      size={size}
      style={{ width: "100%" }}
      value={normalizedValue}
    />
  );
}

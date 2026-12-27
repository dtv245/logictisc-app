/** Địa chỉ mở một danh sách đã lọc sẵn theo một trường. */
export const listFilterUrl = (path: string, field: string, value: string): string =>
  `${path}?${new URLSearchParams({ "filters[0][field]": field, "filters[0][operator]": "eq", "filters[0][value]": value })}`;

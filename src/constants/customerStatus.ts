/** Trạng thái khách hàng theo hợp đồng backend (chữ hoa). */
export const CUSTOMER_STATUS_OPTIONS = [
  { label: "Đang hoạt động", value: "ACTIVE" },
  { label: "Ngừng hoạt động", value: "INACTIVE" },
] as const;

export const getCustomerStatusLabel = (status: string): string =>
  CUSTOMER_STATUS_OPTIONS.find(({ value }) => value === status.trim().toUpperCase())?.label ?? status;

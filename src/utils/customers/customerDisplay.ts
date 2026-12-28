/** Cách ghi thông tin khách hàng trên màn hình. */
import type { TFunction } from "i18next";

import type { ApiError } from "@/types/api.types";
import type { Customer } from "@/types/customers/customer.types";
import { placeName } from "@/utils/loads/loadListRow";
import { isStatus } from "@/utils/status/statusMatch";

export const CUSTOMER_STATUSES = ["ACTIVE", "INACTIVE"] as const;

/** Trạng thái lạ từ backend thì hiện nguyên văn. */
export const customerStatusLabel = (status: string, t: TFunction): string => {
  const known = CUSTOMER_STATUSES.find((value) => isStatus(status, value));
  return known ? t(`customers.status.${known}`) : status;
};

export const customerAddress = (customer: Customer): string =>
  placeName(
    customer.addressLine1, customer.addressLine2, customer.addressCity, customer.addressState, customer.addressZipCode,
    customer.addressCountry,
  );

/** Số để gọi: người liên hệ trước, không có thì số của công ty. */
export const customerPhone = ({ contactPhone, phone }: Customer): string => contactPhone?.trim() || phone?.trim() || "";

/** Trùng mã khách thì backend chỉ báo bằng mã lỗi, không kèm tên ô. */
export const customerFieldErrors = (error: ApiError, t: TFunction): Record<string, string[]> =>
  error.code === "CUSTOMER_CODE_TAKEN" ? { code: [t("customers.form.codeTaken")] } : {};

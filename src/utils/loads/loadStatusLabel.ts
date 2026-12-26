import type { TFunction } from "i18next";

/** Chữ của trạng thái đơn hàng; giá trị lạ từ backend thì hiện nguyên văn. */
export const loadStatusLabel = (status: string, t: TFunction): string =>
  t(`loadList.statuses.${status.toUpperCase()}`, { defaultValue: status });

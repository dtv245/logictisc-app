/** Chữ của một giá trị trong bộ lọc dạng danh sách chọn, dùng chung cho ô lọc, ngăn lọc và chip. */
import type { i18n as I18n } from "i18next";

import type { ResourceFilterControl } from "@/lib/crud/resourceFilterControls";
import { translateOptional } from "@/locales";

export const filterOptionLabel = (
  i18n: I18n,
  { optionLabels = "forms.options", optionNames }: ResourceFilterControl,
  value: string,
): string =>
  optionNames?.[value]
  ?? translateOptional(i18n, (key) => i18n.t(key), `${optionLabels}.${value}`, value);

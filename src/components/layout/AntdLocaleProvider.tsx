/**
 * Nạp locale dựng sẵn của antd theo ngôn ngữ đang chọn.
 *
 * Thiếu bước này thì mọi text do antd tự sinh — "No data" của Table, phân trang,
 * "Not Found" của Select rỗng, nút của Popconfirm — luôn là tiếng Anh, kể cả khi
 * người dùng đã chọn tiếng Việt. Chỉ text của *dự án* đi qua i18next; text của
 * *antd* phải đi qua `ConfigProvider.locale`.
 *
 * Lấy gói từ `antd/es`: bản CommonJS ở `antd/locale` qua Vite thành `{ default: … }`, nên antd
 * không đọc được và quay về tiếng Anh.
 *
 * `i18n.language` có thể là "en-US" nên phải cắt theo dấu gạch, không so khớp tuyệt đối.
 */

import { ConfigProvider, type ThemeConfig } from "antd";
import type { Locale } from "antd/es/locale";
import enUS from "antd/es/locale/en_US";
import jaJP from "antd/es/locale/ja_JP";
import viVN from "antd/es/locale/vi_VN";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

/** antd ghi "Chọn thời điểm" cho cả ô chỉ chọn ngày. */
const VIETNAMESE: Locale = {
  ...viVN,
  DatePicker: viVN.DatePicker && { ...viVN.DatePicker, lang: { ...viVN.DatePicker.lang, placeholder: "Chọn ngày" } },
};

const ANTD_LOCALES: Record<string, Locale> = {
  en: enUS,
  ja: jaJP,
  vi: VIETNAMESE,
};

export const AntdLocaleProvider = ({
  children,
  theme,
}: {
  children: ReactNode;
  theme?: ThemeConfig;
}) => {
  const { i18n } = useTranslation();

  const language = i18n.language.split("-")[0];

  return (
    <ConfigProvider locale={ANTD_LOCALES[language] ?? ANTD_LOCALES.en} theme={theme}>
      {children}
    </ConfigProvider>
  );
};

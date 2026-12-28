import { theme as antdTheme, type ThemeConfig } from "antd";

/** Màu của giao diện, mỗi vai trò một mã cho nền sáng và một mã cho nền tối. */
const LIGHT = {
  accent: "#6a3afe",
  accentSoft: "#f3efff",
  accentText: "#6a3afe",
  accentTextHover: "#5427e0",
  border: "#cbd5e1",
  canvas: "#f8fafc",
  danger: "#be123c",
  dangerBg: "#fff1f2",
  dangerBorder: "#fecdd3",
  hairline: "#e2e8f0",
  hover: "#f1f5f9",
  info: "#1d4ed8",
  infoBg: "#ebf2fe",
  infoBorder: "#c4dafc",
  ok: "#047857",
  okBg: "#e7f8f2",
  okBorder: "#b7ead9",
  subtle: "#f8fafc",
  surface: "#ffffff",
  text: "#0f172a",
  textSecondary: "#475569",
  textTertiary: "#64748b",
  warn: "#f59e0b",
  warnBg: "#fef5e7",
  warnBorder: "#fce2b6",
  warnText: "#92400e",
} as const;

const DARK: Record<keyof typeof LIGHT, string> = {
  accent: "#6a3afe",
  accentSoft: "#251d5a",
  accentText: "#a78bfa",
  accentTextHover: "#c4b5fd",
  border: "#3a4152",
  canvas: "#0b0f19",
  danger: "#fb7185",
  dangerBg: "#351a2f",
  dangerBorder: "#6f2740",
  hairline: "#242a39",
  hover: "#1a2333",
  info: "#60a5fa",
  infoBg: "#182948",
  infoBorder: "#22427a",
  ok: "#34d399",
  okBg: "#113235",
  okBorder: "#11584b",
  subtle: "#1a2333",
  surface: "#111827",
  text: "#f1f5f9",
  textSecondary: "#cbd5e1",
  textTertiary: "#94a3b8",
  warn: "#f59e0b",
  warnBg: "#352d23",
  warnBorder: "#6c4e1c",
  warnText: "#fbbf24",
};

const ACCENT_HOVER = "#5427e0";
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * `darkAlgorithm` tự pha tối các màu gốc (tím `#6a3afe` thành `#5d34db`), nên phải đặt lại đúng mã sau khi nó chạy.
 */
const exactColors = (color: Record<keyof typeof LIGHT, string>): typeof antdTheme.defaultAlgorithm =>
  (seed, map = antdTheme.defaultAlgorithm(seed)) => ({
    ...map,
    colorPrimary: color.accent,
    colorPrimaryActive: ACCENT_HOVER,
    colorPrimaryBg: color.accentSoft,
    colorPrimaryHover: ACCENT_HOVER,
    colorPrimaryText: color.accentText,
    colorLink: color.accentText,
    colorLinkActive: color.accentTextHover,
    colorLinkHover: color.accentTextHover,
    colorError: color.danger,
    colorErrorBg: color.dangerBg,
    colorErrorBorder: color.dangerBorder,
    colorErrorText: color.danger,
    colorInfo: color.info,
    colorInfoBg: color.infoBg,
    colorInfoBorder: color.infoBorder,
    colorInfoText: color.info,
    colorSuccess: color.ok,
    colorSuccessBg: color.okBg,
    colorSuccessBorder: color.okBorder,
    colorSuccessText: color.ok,
    colorWarning: color.warn,
    colorWarningBg: color.warnBg,
    colorWarningBorder: color.warnBorder,
    colorWarningText: color.warnText,
  });

/**
 * Theme của app. Biến CSS tương ứng cho các file `.scss` nằm ở `src/styles/_variables.scss` và `global.scss`.
 * Không đặt `colorBgBase`: `isDarkTheme` nhận ra nền tối nhờ giá trị `#000` mà `darkAlgorithm` đặt vào đó.
 */
export const createAppTheme = ({ dark }: { dark: boolean }): ThemeConfig => {
  const color = dark ? DARK : LIGHT;
  return {
    algorithm: [dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm, exactColors(color)],
    token: {
      fontFamily: "\"Inter Variable\", Inter, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, \"Noto Sans\", sans-serif",
      borderRadius: 8,
      borderRadiusLG: 12,
      controlHeight: 40,
      controlHeightLG: 40,
      controlHeightSM: 32,
      colorPrimary: color.accent,
      colorBgContainer: color.surface,
      colorBgElevated: color.surface,
      colorBgLayout: color.canvas,
      colorBorder: color.border,
      colorBorderSecondary: color.hairline,
      colorText: color.text,
      colorTextDescription: color.textTertiary,
      colorTextPlaceholder: color.textTertiary,
      colorTextSecondary: color.textSecondary,
      colorTextTertiary: color.textTertiary,
      controlItemBgActive: color.accentSoft,
      controlItemBgHover: color.hover,
      controlOutline: dark ? "rgba(167,139,250,0.3)" : "rgba(106,58,254,0.2)",
      controlOutlineWidth: 3,
      fontSizeHeading1: 28,
      fontSizeHeading2: 20,
      fontSizeHeading3: 16,
      fontSizeHeading4: 16,
      fontSizeHeading5: 14,
      lineHeightHeading1: 36 / 28,
      lineHeightHeading2: 28 / 20,
      lineHeightHeading3: 24 / 16,
      lineHeightHeading4: 24 / 16,
      lineHeightHeading5: 20 / 14,
      motionDurationMid: "0.2s",
      motionDurationSlow: "0.24s",
      motionEaseInOut: EASE,
      motionEaseOut: EASE,
    },
    components: {
      // Đỏ của nền tối sáng hơn, chữ trắng trên nút đỏ và trên số đếm không đủ tương phản.
      ...(dark ? { Badge: { colorTextLightSolid: "#0f172a" }, Button: { dangerColor: "#0f172a" } } : {}),
      Card: { headerFontSize: 14, headerHeight: 48 },
      Drawer: { borderRadiusLG: 16 },
      Layout: { headerBg: color.surface, headerHeight: 56, headerPadding: "0 16px", siderBg: color.surface },
      Menu: { itemSelectedBg: color.accentSoft, itemSelectedColor: color.accentText, subMenuItemSelectedColor: color.accentText },
      Modal: { borderRadiusLG: 16, titleFontSize: 16, titleLineHeight: 24 / 16 },
      // Thanh sức chứa và tiến độ: tím, đỏ khi quá tải.
      Progress: { defaultColor: color.accent },
      Statistic: { contentFontSize: 28, titleFontSize: 14 },
      Table: {
        borderColor: color.hairline,
        cellFontSize: 13,
        cellPaddingBlock: 10,
        headerBg: color.subtle,
        headerColor: color.textSecondary,
        rowHoverBg: color.hover,
        rowSelectedBg: color.accentSoft,
        rowSelectedHoverBg: color.accentSoft,
      },
      // Nhãn màu dựng sẵn của antd: chữ cùng bậc với `StatusTag`, vì vàng và cam mặc định khó đọc.
      Tag: {
        borderRadiusSM: 6,
        colorError: color.danger,
        colorInfo: color.info,
        colorSuccess: color.ok,
        colorWarning: color.warnText,
        gold7: color.warnText,
        green7: color.ok,
        orange7: color.warnText,
      },
      Tabs: { inkBarColor: color.accentText, itemSelectedColor: color.accentText },
    },
  };
};

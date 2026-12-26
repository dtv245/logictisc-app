import { theme as antdTheme, type ThemeConfig } from "antd";

/**
 * Theme của app: giữ mặc định của Ant Design, chỉ ghi đè những chỗ bộ màu chuẩn (CM-01) khác đi.
 * Biến CSS tương ứng cho các file `.scss` nằm ở `src/styles/_variables.scss` và `global.scss`.
 */
export const createAppTheme = ({ dark, phone }: { dark: boolean; phone: boolean }): ThemeConfig => ({
  algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
  token: {
    // Chữ phụ đậm hơn mặc định một nấc để đọc được trên nền trắng lẫn nền tối.
    colorTextDescription: dark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.65)",
    // Đỏ và xanh lá mặc định của antd quá nhạt so với chữ. Nền tối đã có tông riêng từ algorithm.
    ...(dark ? {} : {
      colorError: "#cf1322",
      colorErrorBg: "#fff1f0",
      colorErrorBorder: "#ffa39e",
      colorSuccess: "#389e0d",
      colorSuccessBg: "#f6ffed",
      colorSuccessBorder: "#b7eb8f",
    }),
    // Ô nhập và nút cao 32 trên máy tính; điện thoại cần 40 để bấm bằng ngón tay.
    ...(phone ? { controlHeight: 40, controlHeightLG: 40 } : {}),
  },
  components: {
    Layout: { ...(dark ? {} : { headerBg: "#ffffff" }), headerHeight: 56, headerPadding: "0 24px" },
    Menu: { itemHeight: 38 },
    // Chữ vàng và xanh lá mặc định trên nền trắng chỉ tương phản 1,8 và 2,3: dùng màu chữ của tông.
    ...(dark ? {} : { Typography: { colorWarningText: "#874d00", colorSuccessText: "#237804" } }),
  },
});

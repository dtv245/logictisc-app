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
    ...(dark ? { colorLink: "#3c89e8" } : {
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
    // Nhóm chứa mục đang mở cũng xanh. Nền tối cần xanh nhạt hơn để đọc được.
    ...(dark ? { Tabs: { itemSelectedColor: "#3c89e8", inkBarColor: "#3c89e8" } } : {}),
    Menu: dark
      ? { itemHeight: 38, itemSelectedColor: "#65a9f3", subMenuItemSelectedColor: "#65a9f3" }
      : { itemHeight: 38, subMenuItemSelectedColor: "#1677ff" },
    // Chữ mặc định của thẻ và chữ cảnh báo quá nhạt (vàng trên trắng chỉ 1,8): dùng cùng bậc màu
    // chữ với `StatusTag` (xem `utils/statusPalette`).
    ...(dark
      ? { Tag: { colorInfo: "#3c89e8", colorError: "#e84749", purple7: "#ab7ae0", geekblue7: "#7f9ef3" } }
      : {
          Typography: { colorWarningText: "#874d00", colorSuccessText: "#237804" },
          Tag: {
            colorWarning: "#874d00",
            colorSuccess: "#237804",
            colorInfo: "#0958d9",
            gold7: "#874d00",
            orange7: "#ad4e00",
            green7: "#237804",
            cyan7: "#006d75",
          },
        }),
  },
});

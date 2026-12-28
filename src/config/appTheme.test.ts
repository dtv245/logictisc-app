import { theme } from "antd";
import { describe, expect, it } from "vitest";

import { createAppTheme } from "@/config/appTheme";
import { isDarkTheme } from "@/utils/status/statusPalette";
import type { GlobalToken } from "antd";

const tokens = (dark: boolean) => theme.getDesignToken(createAppTheme({ dark })) as GlobalToken;

describe("createAppTheme", () => {
  it("dùng tím làm màu chính, bo góc 8 và 12, ô nhập và nút cao 40", () => {
    expect(tokens(false)).toMatchObject({
      colorPrimary: "#6a3afe",
      colorPrimaryHover: "#5427e0",
      colorLink: "#6a3afe",
      colorBgLayout: "#f8fafc",
      colorError: "#be123c",
      colorSuccess: "#047857",
      borderRadius: 8,
      borderRadiusLG: 12,
      controlHeight: 40,
      controlHeightLG: 40,
      controlHeightSM: 32,
    });
    expect(tokens(false).fontFamily).toContain("Inter Variable");
  });

  it("nền tối giữ đúng mã tím của nút, chữ và link dùng tím nhạt đọc được", () => {
    expect(tokens(true)).toMatchObject({
      colorPrimary: "#6a3afe",
      colorPrimaryHover: "#5427e0",
      colorLink: "#a78bfa",
      colorBgContainer: "#111827",
      colorBgLayout: "#0b0f19",
      colorText: "#f1f5f9",
    });
  });

  it("vẫn nhận ra được đang ở nền nào", () => {
    expect(isDarkTheme(tokens(true))).toBe(true);
    expect(isDarkTheme(tokens(false))).toBe(false);
  });
});

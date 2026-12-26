import { theme } from "antd";
import { describe, expect, it } from "vitest";

import { createAppTheme } from "@/config/appTheme";

const tokens = (options: { dark: boolean; phone: boolean }) => theme.getDesignToken(createAppTheme(options));

describe("createAppTheme", () => {
  it("giữ màu chính, bo góc và cỡ ô nhập mặc định của Ant Design trên máy tính", () => {
    expect(tokens({ dark: false, phone: false })).toMatchObject({
      colorPrimary: "#1677ff",
      borderRadius: 6,
      borderRadiusLG: 8,
      controlHeight: 32,
      colorError: "#cf1322",
      colorSuccess: "#389e0d",
    });
  });

  it("cho ô nhập và nút cao 40 trên điện thoại", () => {
    expect(tokens({ dark: false, phone: true })).toMatchObject({ controlHeight: 40, controlHeightLG: 40 });
  });

  it("dùng tông tối của Ant Design, không mang màu nền sáng sang", () => {
    const dark = tokens({ dark: true, phone: false });
    const antdDark = theme.getDesignToken({ algorithm: theme.darkAlgorithm });

    expect(dark.colorPrimary).toBe(antdDark.colorPrimary);
    expect(dark.colorErrorBg).toBe(antdDark.colorErrorBg);
    expect(dark.colorSuccessBg).toBe(antdDark.colorSuccessBg);
    expect(createAppTheme({ dark: true, phone: false }).components?.Layout).not.toHaveProperty("headerBg");
  });
});

import { theme, type GlobalToken } from "antd";
import { describe, expect, it } from "vitest";

import { createAppTheme } from "@/config/appTheme";
import type { StatusTone } from "@/types/status.types";
import { statusColors } from "@/utils/status/statusPalette";

const TONES: StatusTone[] = [
  "error", "urgent", "warning", "processing", "moving", "success", "suggestion", "neutral",
];

type Rgb = [number, number, number];

/** Đổi `#rgb`, `#rrggbb` hoặc `rgba()` thành RGB sau khi chồng lên nền bên dưới. */
const paint = (color: string, under: Rgb): Rgb => {
  if (color.startsWith("#")) {
    const hex = color.length === 4 ? [...color.slice(1)].map((c) => c + c).join("") : color.slice(1);
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
  }
  const [r, g, b, alpha = 1] = (color.match(/[\d.]+/g) ?? []).map(Number);
  return [r, g, b].map((channel, i) => channel * alpha + under[i] * (1 - alpha)) as Rgb;
};

const luminance = (rgb: Rgb): number => {
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: Rgb, b: Rgb): number => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

describe.each([
  { mode: "sáng", dark: false },
  { mode: "tối", dark: true },
])("bảng màu trạng thái, chế độ $mode", ({ dark }) => {
  const token = theme.getDesignToken(createAppTheme({ dark })) as GlobalToken;

  it.each(TONES)("chữ của tông %s tương phản từ 4,5 trở lên", (tone) => {
    const page = paint(token.colorBgContainer, [255, 255, 255]);
    const colors = statusColors(tone, token);
    const background = paint(colors.background, page);
    expect(contrast(paint(colors.text, background), background)).toBeGreaterThanOrEqual(4.5);
  });
});

it.each([
  {
    colors: ["#f43f5e #be123c", "#f43f5e #be123c", "#f59e0b #92400e", "#3b82f6 #1d4ed8", "#3b82f6 #1d4ed8", "#10b981 #047857", "#4d7c0f #4d7c0f", "#94a3b8 #475569"],
    dark: false,
    mode: "sáng",
  },
  {
    colors: ["#f43f5e #fb7185", "#f43f5e #fb7185", "#f59e0b #fbbf24", "#3b82f6 #60a5fa", "#3b82f6 #60a5fa", "#10b981 #34d399", "#a3e635 #a3e635", "#64748b #cbd5e1"],
    dark: true,
    mode: "tối",
  },
])("chế độ $mode ra đúng mã màu của chấm và chữ, không có viền", ({ colors, dark }) => {
  const token = theme.getDesignToken(createAppTheme({ dark })) as GlobalToken;
  const palette = TONES.map((tone) => statusColors(tone, token));
  expect(palette.map(({ dot, text }) => `${dot} ${text}`)).toEqual(colors);
  expect(new Set(palette.map(({ border }) => border))).toEqual(new Set(["transparent"]));
});

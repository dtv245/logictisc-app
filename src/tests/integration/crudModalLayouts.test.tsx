/** Bề rộng hai cỡ của khung hộp nhập dùng chung (C-02): 860px xếp hai cột, 520px cho hộp tối đa bốn ô. */
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";

vi.mock("react-i18next", async (original) => ({
  ...(await original<typeof import("react-i18next")>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe("Khung hộp nhập dùng chung", () => {
  it.each([
    { size: undefined, width: "860px" },
    { size: "wide" as const, width: "860px" },
    { size: "compact" as const, width: "520px" },
  ])("cỡ $size rộng $width", ({ size, width }) => {
    render(<ResourceModalFrame onCancel={vi.fn()} open size={size} title="Hộp nhập">Nội dung</ResourceModalFrame>);
    expect(document.querySelector(".ant-modal")).toHaveStyle({ width });
  });
});

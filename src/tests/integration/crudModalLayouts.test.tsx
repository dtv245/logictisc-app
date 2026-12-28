/** Khung hộp nhập dùng chung (C-02): 860px xếp hai cột, 520px cho hộp tối đa bốn ô, hộp nào cũng có tên. */
import { render, screen } from "@testing-library/react";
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

  it("đọc được tên hộp bằng trình đọc màn hình, kể cả khi tiêu đề đổi", () => {
    const { rerender } = render(<ResourceModalFrame onCancel={vi.fn()} open title="Hẹn chi trả">Nội dung</ResourceModalFrame>);
    expect(screen.getByRole("dialog", { name: "Hẹn chi trả" })).toBeInTheDocument();
    rerender(<ResourceModalFrame onCancel={vi.fn()} open title={<b>Hủy phiếu thu</b>}>Nội dung</ResourceModalFrame>);
    expect(screen.getByRole("dialog", { name: "Hủy phiếu thu" })).toBeInTheDocument();
  });
});

import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LoadCreateModal } from "@/components/loads/form/LoadCreateModal";
import { openButton, openPopup, renderWithRefine } from "@/tests/fixtures/renderWithRefine";

describe("LoadCreateModal", () => {
  it("giữ form được kết nối khi popup đang đóng", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const rendered = await renderWithRefine(<LoadCreateModal trigger={openButton} />);

    await waitFor(() => {
      expect(document.querySelector("#create-loads-form")).toBeInTheDocument();
    });

    const disconnectedFormWarning = errorSpy.mock.calls.some((args) =>
      args.some((value) =>
        typeof value === "string" && value.includes("Instance created by `useForm` is not connected"),
      ),
    );
    rendered.unmount();
    errorSpy.mockRestore();
    expect(disconnectedFormWarning).toBe(false);
  });

  it("ẩn mục lục Anchor của trang khi mở ở dạng popup", async () => {
    await renderWithRefine(<LoadCreateModal trigger={openButton} />);

    await openPopup();
    await waitFor(() => {
      expect(screen.getByText("Điểm giao hàng")).toBeInTheDocument();
      expect(screen.getByText("Điểm lấy hàng")).toBeInTheDocument();
      expect(screen.getByText("Hàng hóa")).toBeInTheDocument();
      expect(screen.queryByText("Mục lục biểu mẫu")).not.toBeInTheDocument();
    });
  });
});

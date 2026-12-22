import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DriverDirectoryPage } from "@/pages/drivers/DriverDirectoryPage";
import { fillField, renderWithRefine } from "@/tests/fixtures/renderWithRefine";

const { reload } = vi.hoisted(() => ({ reload: vi.fn() }));
vi.mock("@/hooks/drivers/useDriverProfileRequest", () => ({
  useDriverProfileRequest: () => ({
    data: { items: [], currentPage: 1, pageSize: 20, totalItems: 0 },
    error: undefined,
    loading: false,
    reload,
  }),
}));

describe("DriverDirectoryPage", () => {
  it("mở DriverCreateModal khi bấm 'Thêm mới' và tải lại danh bạ sau khi tạo tài xế", async () => {
    const { create } = await renderWithRefine(<DriverDirectoryPage />);

    fireEvent.click(screen.getByRole("button", { name: /Thêm mới/i }));
    const dialog = await screen.findByRole("dialog");
    fillField(/Họ và tên đệm/i, "Nguyễn Văn");
    fillField(/Tên tài xế/i, "Tài");
    fillField(/Email tài xế/i, "tai.driver@company.com");
    fireEvent.click(within(dialog).getByRole("button", { name: /Thêm mới|Tạo/i }));

    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
  });
});

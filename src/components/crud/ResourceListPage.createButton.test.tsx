/** Nút tạo mới của `ResourceListPage`: chỉ có khi màn truyền popup riêng và người dùng có quyền tạo. */
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { renderWithRefine } from "@/tests/fixtures/renderWithRefine";

const COLUMNS = [{ dataIndex: "name", key: "name", title: "Tên" }];
const customerButton = () => <button type="button">Popup riêng Khách hàng</button>;

describe("ResourceListPage — nút tạo mới", () => {
  it("không tự thêm nút tạo khi màn không truyền headerButtons", async () => {
    await renderWithRefine(<ResourceListPage columns={COLUMNS} resource="customers" />);

    expect(await screen.findByRole("columnheader", { name: "Tên" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Tạo|Thêm mới/i })).not.toBeInTheDocument();
  });

  it("hiện headerButtons khi có quyền tạo và ẩn khi không có", async () => {
    const page = <ResourceListPage columns={COLUMNS} headerButtons={customerButton} resource="customers" />;
    const { unmount } = await renderWithRefine(page);
    expect((await screen.findAllByRole("button", { name: "Popup riêng Khách hàng" })).length).toBeGreaterThanOrEqual(1);
    unmount();

    await renderWithRefine(page, { canCreate: false });
    expect(await screen.findByRole("columnheader", { name: "Tên" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Popup riêng Khách hàng" })).not.toBeInTheDocument();
  });
});

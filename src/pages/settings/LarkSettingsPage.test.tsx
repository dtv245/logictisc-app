import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LarkSettingsSourceContext, type LarkSettingsSource } from "@/hooks/lark/larkSettingsSource";
import { LarkSettingsPage } from "@/pages/settings/LarkSettingsPage";
import { renderWithRefine } from "@/tests/fixtures/renderWithRefine";
import type { LarkSettings } from "@/types/lark/larkSettings.types";

const settings: LarkSettings = {
  base: {
    environment: "test",
    tables: [
      { conflicts: [], key: "loads", lastSyncedAt: "2026-12-24T01:05:00Z", rows: 8 },
      { conflicts: [{ appValue: "0901", field: "Số điện thoại", id: "c-1", larkValue: "0902", record: "Lê Minh Tuấn" }], key: "drivers", rows: 6 },
    ],
  },
  bot: {
    groupName: "Nhóm điều phối",
    isEnabled: true,
    rules: [
      { kind: "LOAD_OVERDUE", severity: "HIGH", toGroup: true, toPerson: true },
      { isGroupLocked: true, kind: "PAYROLL_REMINDER", severity: "INFO", toGroup: false, toPerson: true },
    ],
    windows: { CRITICAL: "ANYTIME", HIGH: "SHIFT", INFO: "DIGEST", MEDIUM: "WORK_HOURS" },
  },
  employees: [
    { id: "e-1", isLinked: true, name: "Lê Thị Lan", title: "Điều phối viên" },
    { id: "e-2", isLinked: false, name: "Đỗ Văn Hải", title: "Quản lý bãi" },
  ],
  signIn: { appName: "App", callbackUrl: "https://app.example/auth/callback", isAutomatic: false, isEnabled: true, maskedAppId: "cli_8f2c" },
};
const done = () => vi.fn(async () => undefined);
const source = {
  check: vi.fn<LarkSettingsSource["check"]>(), findPeople: vi.fn<LarkSettingsSource["findPeople"]>(), link: done(),
  load: vi.fn<LarkSettingsSource["load"]>(), resolveConflict: done(), sendTest: done(), setAutomaticSignIn: done(),
  setBotEnabled: done(), setRule: done(), sync: done(), unlink: done(),
};
const open = (value: LarkSettingsSource | null = source as unknown as LarkSettingsSource) =>
  renderWithRefine(<LarkSettingsSourceContext.Provider value={value}><LarkSettingsPage /></LarkSettingsSourceContext.Provider>);

describe("Kết nối Lark", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    source.load.mockResolvedValue(settings);
    source.findPeople.mockResolvedValue([{ id: "p-1", name: "Đỗ Văn Hải" }]);
  });

  it("chưa có API thì nói rõ là chưa kết nối, không hiện số liệu hay nút bấm được", async () => {
    await open(null);
    expect(screen.getByText("Màn này chưa kết nối với máy chủ")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Kiểm tra kết nối/u })).toBeDisabled();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });

  it("khóa cột nhóm của tin lương, loại khác thì đổi được", async () => {
    await open();
    expect(await screen.findByRole("checkbox", { name: "Gửi vào nhóm: Nhắc kỳ lương" })).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: "Gửi vào nhóm: Đơn quá hẹn giao" }));
    await waitFor(() => expect(source.setRule).toHaveBeenCalledWith("LOAD_OVERDUE", "group", false));
    await waitFor(() => expect(source.load).toHaveBeenCalledTimes(2));
  });

  it("dòng xung đột chờ người chọn giữ bản nào", async () => {
    await open();
    fireEvent.click(await screen.findByText("1 dòng xung đột"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("0901")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Giữ bản trên Lark" }));
    await waitFor(() => expect(source.resolveConflict).toHaveBeenCalledWith("c-1", "lark"));
  });

  it("liên kết tay người chưa ghép được", async () => {
    await open();
    fireEvent.click(await screen.findByRole("button", { name: "Liên kết tài khoản Lark của Đỗ Văn Hải" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("button", { name: "Liên kết" })).toBeDisabled();
    fireEvent.mouseDown(within(dialog).getByRole("combobox"));
    fireEvent.click(await screen.findByTitle("Đỗ Văn Hải"));
    fireEvent.click(within(dialog).getByRole("button", { name: "Liên kết" }));
    await waitFor(() => expect(source.link).toHaveBeenCalledWith("e-2", "p-1"));
  });

  it("gỡ liên kết phải xác nhận trước", async () => {
    await open();
    fireEvent.click(await screen.findByRole("button", { name: "Gỡ liên kết tài khoản Lark của Lê Thị Lan" }));
    expect(source.unlink).not.toHaveBeenCalled();
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Gỡ liên kết" }));
    await waitFor(() => expect(source.unlink).toHaveBeenCalledWith("e-1"));
  });

  it("kiểm tra kết nối nói rõ hỏng ở phần nào", async () => {
    source.check.mockResolvedValue([{ isOk: true, part: "bot" }, { isOk: false, part: "callback" }]);
    await open();
    fireEvent.click(await screen.findByRole("button", { name: /Kiểm tra kết nối/u }));
    expect(await screen.findByText("Có 1 phần đang hỏng")).toBeInTheDocument();
    expect(screen.getByText("Địa chỉ quay về: chưa khai trong ứng dụng Lark")).toBeInTheDocument();
  });

  it("đọc lỗi thì cho thử lại", async () => {
    source.load.mockRejectedValueOnce(new Error("mất mạng"));
    await open();
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("1 trên 2 đã liên kết")).toBeInTheDocument();
  });
});

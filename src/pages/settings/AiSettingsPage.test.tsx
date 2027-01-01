import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/httpError";
import { AiSettingsPage } from "@/pages/settings/AiSettingsPage";
import { renderWithRefine } from "@/tests/fixtures/renderWithRefine";
import type { AiRun, AiSettings } from "@/types/ai/aiSettings.types";

const api = vi.hoisted(() => ({ fetchAiRuns: vi.fn(), fetchAiSettings: vi.fn() }));
vi.mock("@/api/ai/ai.api", async (original) => ({ ...(await original<object>()), ...api }));
const provider = vi.hoisted(() => ({ fetchAiProviderSettings: vi.fn() }));
vi.mock("@/api/ai/aiProvider.api", async (original) => ({ ...(await original<object>()), ...provider }));
/** Máy chủ bản cũ, chưa cho chọn dịch vụ AI. */
const noProviderApi = new ApiHttpError({ code: "NOT_FOUND", message: "", requestId: null, statusCode: 404 });

const settings: AiSettings = {
  cooldownMinutes: 10, defaults: { dispatchEnabled: true, gapEnabled: true }, dispatchEnabled: true,
  gapEnabled: true, isAutonomousLocked: true, maxAsks: 5, maxTokens: 4096, model: "llama-3.3", provider: "Groq",
};
const run: AiRun = {
  createdAt: "2026-12-27T02:12:00Z", id: "run-1", inputTokens: 1840, latencyMs: 2350, model: "llama-3.3", outputTokens: 312,
  source: "groq_llm_evidence_rerank_v1", status: "SUCCESS", summary: "Xe ở gần điểm lấy nhất.", type: "DISPATCH_OPTIMIZATION",
};
const open = (tab = "") => renderWithRefine(<AiSettingsPage />, { at: { path: "/settings/ai", url: `/settings/ai${tab}` } });

describe("Cài đặt AI", () => {
  beforeEach(() => {
    api.fetchAiSettings.mockReset().mockResolvedValue(settings);
    provider.fetchAiProviderSettings.mockReset().mockRejectedValue(noProviderApi);
    api.fetchAiRuns.mockReset().mockResolvedValue({ items: [run], totalItems: 1 });
  });

  it("máy chủ chưa cho chọn dịch vụ thì chỉ để xem: không có nút lưu và không ô nhập nào", async () => {
    await open();
    expect(await screen.findByRole("switch", { name: "Kiểm tra thông tin thiếu" })).toBeChecked();
    expect(screen.getByRole("switch", { name: "Tự gán xe không cần người duyệt" })).not.toBeChecked();
    for (const control of screen.getAllByRole("switch")) expect(control).toBeDisabled();
    expect(screen.queryByRole("button", { name: /lưu/iu })).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByText("Đang dùng Groq")).toBeInTheDocument();
    expect(screen.getByText("llama-3.3")).toBeInTheDocument();
  });

  it("máy chủ cho chọn dịch vụ thì có chỗ đổi, các công tắc vẫn chỉ để xem", async () => {
    provider.fetchAiProviderSettings.mockResolvedValue({
      canStoreKeys: true, choice: "Server", providers: [{ defaultModel: "gemini-3.5-flash-lite", name: "Gemini" }],
    });
    await open();
    expect(await screen.findByRole("radio", { name: /Google Gemini/u })).toBeEnabled();
    expect(screen.getByText(/chỉ đổi được dịch vụ AI bên ngoài/u)).toBeInTheDocument();
    for (const control of screen.getAllByRole("switch")) expect(control).toBeDisabled();
  });

  it("chưa nối dịch vụ AI thì nói rõ phần nào vẫn chạy", async () => {
    api.fetchAiSettings.mockResolvedValue({ ...settings, model: undefined, provider: undefined });
    await open();
    expect(await screen.findByText("Không dùng")).toBeInTheDocument();
    expect(screen.getByText(/Vẫn chạy: kiểm tra thông tin thiếu/u)).toBeInTheDocument();
  });

  it("công ty bật khác mặc định của máy chủ thì ghi ra", async () => {
    api.fetchAiSettings.mockResolvedValue({ ...settings, gapEnabled: false });
    await open();
    expect(await screen.findByText(/Công ty này tắt riêng/u)).toBeInTheDocument();
  });

  it("tải lỗi thì báo và cho thử lại", async () => {
    api.fetchAiSettings.mockRejectedValueOnce(new Error("mất mạng"));
    await open();
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("Đang dùng Groq")).toBeInTheDocument();
  });

  it("backend từ chối thì báo không có quyền, không mời thử lại", async () => {
    api.fetchAiSettings.mockRejectedValue(new ApiHttpError({ code: "ACCESS_DENIED", message: "", requestId: null, statusCode: 403 }));
    await open();
    expect(await screen.findByText("Không có quyền truy cập")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Thử lại" })).not.toBeInTheDocument();
  });

  it("nhật ký lọc theo kết quả và mở được từng lần chạy", async () => {
    await open("?tab=log");
    const log = await screen.findByTestId("ai-run-log");
    fireEvent.click(await within(log).findByRole("button", { name: "Đề xuất điều phối" }));
    expect(await screen.findByText("Xe ở gần điểm lấy nhất.")).toBeInTheDocument();
    expect(screen.getByText("groq_llm_evidence_rerank_v1")).toBeInTheDocument();
    fireEvent.click(within(log).getByRole("tab", { name: "Thiếu dữ liệu" }));
    expect(api.fetchAiRuns).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, status: "FALLBACK" }), expect.anything());
  });

  it("nhật ký trống và nhật ký lỗi hiện khác nhau", async () => {
    api.fetchAiRuns.mockRejectedValueOnce(new Error("mất mạng")).mockResolvedValue({ items: [], totalItems: 0 });
    await open("?tab=log");
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("AI chưa chạy lần nào.")).toBeInTheDocument();
  });
});

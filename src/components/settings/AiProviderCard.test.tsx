import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AiProviderCard } from "@/components/settings/AiProviderCard";
import { useAiProvider } from "@/hooks/ai/useAiProvider";
import { ApiHttpError } from "@/lib/httpError";
import { renderWithRefine } from "@/tests/fixtures/renderWithRefine";
import type { AiProviderSettings } from "@/types/ai/aiProvider.types";

const api = vi.hoisted(() => ({
  checkAiProvider: vi.fn(), fetchAiProviderSettings: vi.fn(), removeAiProviderKey: vi.fn(), saveAiProvider: vi.fn(),
}));
vi.mock("@/api/ai/aiProvider.api", () => api);

const KEY = "khoa-gia-de-kiem-thu-0001";
const settings: AiProviderSettings = {
  canStoreKeys: true,
  choice: "Server",
  providers: [
    { defaultModel: "openai/gpt-oss-20b", name: "Groq" },
    { defaultModel: "gemini-3.5-flash-lite", name: "Gemini" },
  ],
  server: { model: "openai/gpt-oss-20b", name: "Groq" },
};
const withGemini: AiProviderSettings = {
  ...settings,
  choice: "Gemini",
  providers: [settings.providers[0], { ...settings.providers[1], keyLast4: "0001" }],
};

const Card = () => <AiProviderCard inUse={{ maxTokens: 4096, model: "m", provider: "Groq" }} provider={useAiProvider()} />;
const open = async () => {
  await renderWithRefine(<Card />);
  await screen.findByRole("radio", { name: /Theo máy chủ/u });
};
const choose = (name: RegExp) => fireEvent.click(screen.getByRole("radio", { name }));
const typeKey = (value: string) => fireEvent.change(screen.getByLabelText("Khóa API"), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("Dịch vụ AI bên ngoài", () => {
  beforeEach(() => {
    api.fetchAiProviderSettings.mockReset().mockResolvedValue(settings);
    api.saveAiProvider.mockReset().mockResolvedValue(withGemini);
    api.removeAiProviderKey.mockReset().mockResolvedValue(settings);
    api.checkAiProvider.mockReset().mockResolvedValue({ models: ["gemini-3.5-flash-lite", "gemini-3.8-flash"], status: "OK" });
  });

  it("chọn Gemini, nhập khóa rồi lưu; lưu xong tự kiểm tra và xóa khóa khỏi ô nhập", async () => {
    await open();
    expect(screen.getByRole("button", { name: "Lưu" })).toBeDisabled();
    choose(/Google Gemini/u);
    typeKey(KEY);
    press("Lưu");

    await waitFor(() => expect(api.saveAiProvider.mock.calls[0]?.[0]).toEqual({ apiKey: KEY, choice: "Gemini", model: undefined }));
    expect(await screen.findByText("Google Gemini nhận khóa này và có mô hình gemini-3.5-flash-lite.")).toBeInTheDocument();
    expect(screen.queryByText(/Chưa lưu/u)).not.toBeInTheDocument();
    expect(api.checkAiProvider.mock.calls[0]?.[0]).toEqual({ model: undefined, name: "Gemini" });
    expect(screen.getByLabelText("Khóa API")).toHaveValue("");
    expect(screen.getByText(/Đã lưu khóa kết thúc bằng 0001, để trống/u)).toBeInTheDocument();
  });

  it("thiếu khóa hoặc khóa quá ngắn thì báo dưới ô và không gửi gì", async () => {
    await open();
    choose(/Google Gemini/u);
    expect(screen.getByRole("button", { name: "Kiểm tra kết nối" })).toBeDisabled();
    press("Lưu");
    expect(await screen.findByText("Nhập khóa API của Google Gemini")).toBeInTheDocument();
    typeKey("ngan");
    press("Lưu");
    expect(await screen.findByText(/Khóa API dài từ 20 ký tự/u)).toBeInTheDocument();
    expect(api.saveAiProvider).not.toHaveBeenCalled();
  });

  it("kiểm tra khóa chưa lưu thì nhắc phải lưu; sửa khóa thì kết quả cũ biến mất", async () => {
    await open();
    choose(/Google Gemini/u);
    typeKey(KEY);
    press("Kiểm tra kết nối");

    expect(await screen.findByText("Chưa lưu. Bấm Lưu để bắt đầu dùng.")).toBeInTheDocument();
    expect(api.checkAiProvider.mock.calls[0]?.[0]).toEqual({ apiKey: KEY, model: undefined, name: "Gemini" });
    typeKey(`${KEY}2`);
    await waitFor(() => expect(screen.queryByText(/nhận khóa này/u)).not.toBeInTheDocument());
    expect(api.saveAiProvider).not.toHaveBeenCalled();
  });

  it.each([
    ["KEY_REJECTED", /không nhận khóa này/u],
    ["MODEL_NOT_FOUND", /không có mô hình gemini-3.5-flash-lite/u],
    ["QUOTA_EXCEEDED", /hết hạn mức/u],
    ["REQUEST_REJECTED", /từ chối yêu cầu/u],
    ["UNAVAILABLE", /chưa gọi được Google Gemini/u],
  ])("kết quả %s có câu riêng", async (status, sentence) => {
    api.fetchAiProviderSettings.mockResolvedValue(withGemini);
    api.checkAiProvider.mockResolvedValue({ models: [], status });
    await open();
    press("Kiểm tra kết nối");
    expect(await screen.findByText(sentence)).toBeInTheDocument();
  });

  it("lưu lỗi thì giữ nguyên khóa vừa nhập để thử lại", async () => {
    api.saveAiProvider.mockRejectedValue(
      new ApiHttpError({ code: "AI_KEY_STORAGE_NOT_CONFIGURED", message: "Máy chủ chưa có khóa mã hóa.", requestId: null, statusCode: 503 }),
    );
    await open();
    choose(/Google Gemini/u);
    typeKey(KEY);
    press("Lưu");
    expect(await screen.findByText(/Máy chủ chưa có khóa mã hóa/u)).toBeInTheDocument();
    expect(screen.getByLabelText("Khóa API")).toHaveValue(KEY);
    expect(api.checkAiProvider).not.toHaveBeenCalled();
  });

  it("chọn Không dùng thì không hỏi khóa", async () => {
    await open();
    choose(/Không dùng/u);
    expect(screen.queryByLabelText("Khóa API")).not.toBeInTheDocument();
    press("Lưu");
    await waitFor(() => expect(api.saveAiProvider.mock.calls[0]?.[0]).toEqual({ choice: "None" }));
    expect(api.checkAiProvider).not.toHaveBeenCalled();
  });

  it("xóa khóa phải xác nhận, xong quay về theo máy chủ", async () => {
    api.fetchAiProviderSettings.mockResolvedValue(withGemini);
    await open();
    press("Xóa khóa Google Gemini đã lưu");
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/quay về theo cài đặt của máy chủ/u)).toBeInTheDocument();
    expect(api.removeAiProviderKey).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Xóa khóa đã lưu" }));
    await waitFor(() => expect(api.removeAiProviderKey.mock.calls[0]?.[0]).toBe("Gemini"));
    await waitFor(() => expect(screen.getByRole("radio", { name: /Theo máy chủ/u })).toBeChecked());
  });

  it("máy chủ chưa có khóa mã hóa thì nói rõ và khóa ô nhập", async () => {
    api.fetchAiProviderSettings.mockResolvedValue({ ...settings, canStoreKeys: false });
    await open();
    choose(/^Groq/u);
    expect(await screen.findByText("Máy chủ chưa lưu được khóa API")).toBeInTheDocument();
    expect(screen.getByLabelText("Khóa API")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Lưu" })).toBeDisabled();
  });

  it("máy chủ bản cũ thì chỉ hiện dịch vụ đang dùng, không có nút nào", async () => {
    api.fetchAiProviderSettings.mockRejectedValue(
      new ApiHttpError({ code: "NOT_FOUND", message: "", requestId: null, statusCode: 404 }),
    );
    await renderWithRefine(<Card />);
    expect(await screen.findByText("Nằm trên máy chủ, không hiện ở đây")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("tải lỗi thì cho thử lại", async () => {
    api.fetchAiProviderSettings.mockRejectedValueOnce(new Error("mất mạng"));
    await renderWithRefine(<Card />);
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByRole("radio", { name: /Theo máy chủ/u })).toBeChecked();
  });
});

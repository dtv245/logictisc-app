/**
 * Nhớ các câu lỗi vừa nhận từ API kèm mã lỗi của chúng.
 *
 * Refine chỉ chuyển `error.message` dạng chuỗi sang notification provider, làm mất mã
 * lỗi và params. Provider tra lại ở đây để dịch theo mã thay vì đoán từ nội dung câu.
 * Câu không có trong danh sách là chữ của chính ứng dụng và được giữ nguyên.
 */
import type { BackendMessage } from "@/types/notificationProvider.types";

const MAX_MESSAGES = 50;
const recentMessages = new Map<string, BackendMessage>();

export const rememberBackendMessage = (error: BackendMessage): void => {
  const sentence = error.message.trim();
  if (!sentence) return;

  recentMessages.delete(sentence);
  recentMessages.set(sentence, error);
  if (recentMessages.size > MAX_MESSAGES) {
    const oldest = recentMessages.keys().next().value;
    if (oldest !== undefined) recentMessages.delete(oldest);
  }
};

export const findBackendMessage = (sentence: string): BackendMessage | undefined =>
  recentMessages.get(sentence.trim());

/** Dịch vụ AI bên ngoài gọi được, đúng tên backend dùng. */
export type AiProviderName = "Gemini" | "Groq";
/** `Server`: theo cài đặt của máy chủ. `None`: công ty không dùng dịch vụ nào. */
export type AiProviderChoice = AiProviderName | "None" | "Server";

export interface AiProviderOption {
  defaultModel: string;
  /** Bốn ký tự cuối của khóa đã lưu. Máy chủ không bao giờ gửi lại cả khóa. */
  keyLast4?: string;
  /** Mô hình công ty đã chọn; không có thì đang theo `defaultModel`. */
  model?: string;
  name: AiProviderName;
}

/** Cài đặt ở `GET /api/ai/provider`. */
export interface AiProviderSettings {
  /** Máy chủ có khóa mã hóa thì mới lưu được khóa API. */
  canStoreKeys: boolean;
  choice: AiProviderChoice;
  providers: readonly AiProviderOption[];
  /** Nghĩa của lựa chọn `Server` lúc này; không có nghĩa là máy chủ không cài dịch vụ nào. */
  server?: { model: string; name: string };
}

export interface AiProviderInput {
  /** Bỏ trống thì giữ khóa đã lưu. */
  apiKey?: string;
  choice: AiProviderChoice;
  /** Bỏ trống thì theo mặc định của dịch vụ. */
  model?: string;
}

export const AI_PROVIDER_CHECK_STATUSES = [
  "OK", "MODEL_NOT_FOUND", "KEY_REJECTED", "QUOTA_EXCEEDED", "REQUEST_REJECTED", "UNAVAILABLE",
] as const;
export type AiProviderCheckStatus = (typeof AI_PROVIDER_CHECK_STATUSES)[number];

export interface AiProviderCheck {
  /** Các mô hình khóa này dùng được, để chọn. */
  models: readonly string[];
  status: AiProviderCheckStatus;
}

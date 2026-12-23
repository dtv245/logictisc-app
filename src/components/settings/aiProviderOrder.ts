import type { AiProviderId } from "@/types/ai-dispatch/aiConfig.types";

/** Thứ tự nhà cung cấp trên tab và trong ô chọn. */
export const PROVIDER_ORDER: AiProviderId[] = [
  "openai",
  "gemini",
  "claude",
  "deepseek",
  "custom",
];

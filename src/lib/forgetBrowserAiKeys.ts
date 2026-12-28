/** Hộp cài đặt AI cũ lưu khóa API ngay trong trình duyệt. Hộp đó đã bỏ, nên xóa luôn khóa còn sót trên máy người dùng. */
const OLD_AI_SETTINGS_KEY = "logistics_ai_dispatch_settings";

export const forgetBrowserAiKeys = () => {
  try {
    window.localStorage.removeItem(OLD_AI_SETTINGS_KEY);
  } catch {
    // Trình duyệt chặn lưu trữ thì cũng không có gì để xóa.
  }
};

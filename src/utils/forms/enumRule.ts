/** Quy tắc AntD Form: chặn lưu nếu giá trị đang giữ nằm ngoài danh sách mã hợp lệ (L-09). */
export const allowedEnumRule = (allowed: readonly string[], message: string) => ({
  validator: async (_: unknown, value: unknown) => {
    if (value == null || value === "") return;
    if (!allowed.includes(String(value))) throw new Error(message);
  },
});

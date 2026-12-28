/** Chữ thường không dấu, để gõ "nguyen" vẫn tìm ra "Nguyễn". */
export const searchableText = (value: string): string =>
  value.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();

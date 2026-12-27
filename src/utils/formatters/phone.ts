/** Địa chỉ `tel:` để bấm gọi: chỉ giữ chữ số và dấu cộng. */
export const telHref = (phone: string): string => `tel:${phone.replace(/[^\d+]/g, "")}`;

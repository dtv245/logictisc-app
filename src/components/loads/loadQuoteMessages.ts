/** Thông điệp tiếng Việt cho lỗi báo giá (mã lỗi từ RateRuleResolver / RatingQuoteService). */
import type { ApiHttpError } from "@/lib/httpError";

const ERROR_MESSAGE: Record<string, string> = {
  RATE_RULE_NOT_FOUND:
    "Chưa có bảng giá áp dụng cho khách hàng, ngày lấy hàng và loại dịch vụ này. Kế toán cần cấu hình bảng giá (rate rule).",
  RATE_RULE_AMBIGUOUS:
    "Có nhiều bảng giá cùng độ ưu tiên khớp với đơn này. Kế toán cần điều chỉnh để chỉ còn một bảng giá.",
  QUOTE_ROUTING_UNAVAILABLE:
    "Máy chủ chưa tính được tuyến đường bộ nên chưa báo giá theo quãng đường. Hãy thử lại sau.",
  RATING_CURRENCY_UNSUPPORTED: "Tiền tệ không được hỗ trợ cho bảng giá.",
  CURRENCY_MISMATCH: "Bảng giá phù hợp dùng tiền tệ khác với đơn hàng.",
};

export const quoteErrorMessage = (error: ApiHttpError): string => {
  if (error.statusCode === 403) return "Tài khoản của bạn không có quyền xem báo giá.";
  return ERROR_MESSAGE[error.code] ?? error.message;
};

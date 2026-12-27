/** Câu giải thích khi chưa báo giá được (mã lỗi từ RateRuleResolver / RatingQuoteService). */
import type { TFunction } from "i18next";

import type { ApiHttpError } from "@/lib/httpError";

export const quoteErrorMessage = (error: ApiHttpError, t: TFunction): string =>
  error.statusCode === 403
    ? t("loadForm.quote.errors.FORBIDDEN")
    : t(`loadForm.quote.errors.${error.code}`, { defaultValue: error.message });

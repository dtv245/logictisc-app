/** Câu giải thích vì sao backend chưa tính hoặc chưa trả được, từ một hoặc nhiều mã cách nhau bằng dấu phẩy. */
import type { TFunction } from "i18next";

import { resolveApiErrorMessage } from "@/utils/http/errorMessages";

const CODES = /^[A-Z][A-Z0-9_]*(?:,[A-Z][A-Z0-9_]*)*$/;

export const payrollReasonText = (reason: string, t: TFunction): string =>
  CODES.test(reason)
    ? reason
      .split(",")
      .map((code) => resolveApiErrorMessage(code, {}, "", t) || t("payrollRuns.unknownReason", { code }))
      .join(" ")
    : reason;

/** Backend codes added with the load-immutability, enum-vocabulary and AI-gap contracts. */
import { createInstance, type i18n } from "i18next";
import { beforeAll, describe, expect, it } from "vitest";

import { enMessages } from "@/locales/en";
import { viMessages } from "@/locales/vi";
import { createApiErrorNotification } from "@/lib/apiErrorNotification";
import { toRefineHttpError } from "@/lib/httpError";

let translations: i18n;
beforeAll(async () => {
  translations = createInstance();
  await translations.init({
    lng: "vi",
    resources: { en: { translation: enMessages }, vi: { translation: viMessages } },
    interpolation: { escapeValue: false },
  });
});

const meta = { timestamp: "2026-12-18T03:00:00Z", path: "/api/loads/1", requestId: "req-1" };

const failure = (statusCode: number, body: Record<string, unknown>) =>
  toRefineHttpError(statusCode, { success: false, data: null, errors: [], meta, params: {}, ...body });

const describe_ = (error: unknown, locale = "vi") =>
  createApiErrorNotification(error, translations.getFixedT(locale)).description;

describe("new API error codes", () => {
  it("translates LOAD_IMMUTABLE_STATUS instead of showing the English backend sentence", () => {
    const error = failure(422, {
      code: "LOAD_IMMUTABLE_STATUS",
      message: "Cannot update load in final status: DELIVERED",
      params: { status: "DELIVERED" },
    });
    expect(describe_(error)).toBe("Đơn hàng đang ở trạng thái DELIVERED nên không thể thay đổi nữa.");
    expect(describe_(error, "en")).toBe("This load is DELIVERED and can no longer be changed.");
  });

  it("translates ENUM_VALUE_INVALID into plain language and keeps params.allowed parsed", () => {
    const error = failure(400, {
      code: "ENUM_VALUE_INVALID",
      message: "status must be one of [PENDING, ASSIGNED]",
      params: { field: "status", allowed: ["PENDING", "ASSIGNED"] },
      errors: [{
        field: "status",
        code: "ENUM_VALUE_INVALID",
        message: "must be one of PENDING, ASSIGNED",
        params: { allowed: ["PENDING", "ASSIGNED"] },
      }],
    });
    expect(describe_(error)).toBe(
      "Giá trị đã chọn không còn được hỗ trợ. Vui lòng chọn lại trong danh sách.",
    );
    expect(describe_(error, "en")).toBe(
      "The selected value is no longer supported. Please choose an option from the list.",
    );
    expect(error.backendErrors[0]?.params).toEqual({ allowed: "PENDING, ASSIGNED" });
  });

  it("translates GAP_STILL_VIOLATED with the rule and field from params", () => {
    const error = failure(409, {
      code: "GAP_STILL_VIOLATED",
      message: "Đơn hàng vẫn vi phạm luật MISSING_REVENUE. Hãy cập nhật trường deliveryCostAmount của đơn hàng trước, hoặc bỏ qua gap.",
      params: { ruleCode: "MISSING_REVENUE", fieldName: "deliveryCostAmount" },
    });
    expect(describe_(error)).toBe(
      "Đơn hàng vẫn vi phạm luật MISSING_REVENUE. Hãy cập nhật trường deliveryCostAmount của đơn hàng trước, hoặc bỏ qua gap.",
    );
  });
});

/** Thông báo lỗi phải theo ngôn ngữ giao diện, kể cả khi backend trả câu bằng ngôn ngữ khác. */
import i18n from "i18next";
import { beforeEach, describe, expect, it } from "vitest";

import { createApiErrorNotification } from "@/lib/apiErrorNotification";
import { toRefineHttpError } from "@/lib/httpError";
import { resolveNotificationContent } from "@/providers/notification-provider";
import { setTestLocale } from "@/tests/testLocale";
import { apiErrorText } from "@/utils/http/apiErrorText";

const VIETNAMESE = /[ăâđêôơưàáảãạ]/i;
const failure = (statusCode: number, code: string, message: string) => toRefineHttpError(statusCode, {
  success: false, data: null, errors: [], params: {}, code, message,
  meta: { timestamp: "2026-12-24T03:00:00Z", path: "/api/test", requestId: "req-1" },
});
const direct = (error: unknown) => createApiErrorNotification(error, i18n.t).description;
/** Refine và các hook chỉ đưa cho provider một chuỗi, không còn mã lỗi. */
const viaProvider = (error: Error, message = "Lỗi") =>
  resolveNotificationContent({ type: "error", message, description: error.message }, i18n.t);

const englishSentence = () => failure(400, "ATTENDANCE_SHIFT_OVERLAP", "The attendance time range overlaps with another shift for this driver");
const vietnameseSentence = () => failure(409, "DECISION_NOT_PENDING", "Quyết định không ở trạng thái Suggested để phê duyệt.");
const unknownCode = () => failure(409, "BRAND_NEW_CODE", "Something the frontend has never seen");

describe("giao diện tiếng Việt", () => {
  beforeEach(async () => { await setTestLocale("vi"); });

  it("dịch câu tiếng Anh theo mã ở mọi đường hiển thị", () => {
    const expected = "Thời gian này trùng với một ca làm việc khác của tài xế.";
    expect(direct(englishSentence())).toBe(expected);
    expect(viaProvider(englishSentence()).description).toBe(expected);
    expect(apiErrorText(englishSentence(), i18n.t, "")).toBe(expected);
  });

  it("dịch cả khi câu của backend nằm ở tiêu đề", () => {
    const error = englishSentence();
    expect(resolveNotificationContent({ type: "error", message: error.message }, i18n.t).message)
      .toBe("Thời gian này trùng với một ca làm việc khác của tài xế.");
  });

  it("giữ nguyên câu tiếng Việt của backend", () => {
    expect(direct(vietnameseSentence())).toBe("Quyết định không ở trạng thái Suggested để phê duyệt.");
    expect(viaProvider(vietnameseSentence()).description).toBe("Quyết định không ở trạng thái Suggested để phê duyệt.");
  });

  it("dùng câu chung kèm mã lỗi khi mã chưa có bản dịch", () => {
    const expected = "Yêu cầu xung đột với trạng thái dữ liệu hiện tại. (BRAND_NEW_CODE)";
    expect(direct(unknownCode())).toBe(expected);
    expect(viaProvider(unknownCode()).description).toBe(expected);
  });

  it("không hiện câu kỹ thuật tiếng Anh khi mất mạng", () => {
    const offline = toRefineHttpError(0, undefined, { fallbackCode: "ERR_NETWORK", fallbackMessage: "Network Error" });
    expect(viaProvider(offline, "Đã xảy ra lỗi (mã: 0)")).toEqual(expect.objectContaining({
      message: "Mất kết nối với máy chủ", description: expect.stringMatching(VIETNAMESE),
    }));
  });

  it("không đổi chữ của chính ứng dụng", () => {
    expect(resolveNotificationContent({ type: "error", message: "Tiêu đề", description: "Container ABC-1" }, i18n.t))
      .toEqual(expect.objectContaining({ message: "Tiêu đề", description: "Container ABC-1" }));
  });
});

describe("giao diện tiếng Anh", () => {
  beforeEach(async () => { await setTestLocale("en"); });

  it("giữ nguyên câu tiếng Anh cụ thể của backend", () => {
    expect(viaProvider(englishSentence()).description).toBe("The attendance time range overlaps with another shift for this driver");
  });

  it("dịch câu tiếng Việt của backend sang tiếng Anh", () => {
    expect(direct(vietnameseSentence())).toBe("This suggestion is no longer waiting for a decision.");
    expect(viaProvider(vietnameseSentence()).description).toBe("This suggestion is no longer waiting for a decision.");
  });

  it.each(["create", "edit", "delete"])("thông báo %s thành công không còn chữ tiếng Việt", (action) => {
    const message = i18n.t(`notifications.${action}Success`);
    const { message: title } = resolveNotificationContent({ type: "success", key: `${action}-customers-notification`, message }, i18n.t);
    expect(title).toMatch(/^Customer (created|updated|deleted) successfully$/);
  });

  it.each([401, 403, 404, 500])("lỗi HTTP %s không có mô tả dùng câu tiếng Anh", (status) => {
    const content = resolveNotificationContent({ type: "error", message: `Error (status code: ${status})` }, i18n.t);
    expect(`${String(content.message)} ${String(content.description)}`).not.toMatch(VIETNAMESE);
  });
});

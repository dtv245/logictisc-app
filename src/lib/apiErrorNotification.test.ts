import i18n from "i18next";
import { beforeAll, describe, expect, it } from "vitest";
import { resolveNotificationError } from "@/lib/apiErrorNotification";
import { setTestLocale } from "@/tests/testLocale";

beforeAll(() => setTestLocale("vi"));

describe("notification lỗi không có mã", () => {
  it.each([
    ["Đã xảy ra lỗi (mã: )", "Đã xảy ra lỗi"],
    ["Error (status code: )", "Error"],
  ])("không hiển thị nhãn mã rỗng: %s", (title, expected) => {
    const result = resolveNotificationError({
      kind: "compatibility", t: i18n.t, rawMessage: title, rawDescription: "",
      message: title, operation: "unknown",
      statusCode: undefined, resourceLabel: undefined, description: undefined,
    });
    expect(result.message).toBe(expected);
  });
});

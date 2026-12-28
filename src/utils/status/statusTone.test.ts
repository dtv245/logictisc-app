/**
 * Bảng tra `statusTone`.
 *
 * Hai nhóm khẳng định ở đây không phải kiểm tra "hàm chạy được" mà kiểm tra hai
 * hợp đồng dễ vỡ khi có người thêm giá trị mới:
 *
 * 1. Hàm **toàn phần** — mọi đầu vào đều ra một tone. Trạng thái trong hệ thống
 *    này phần lớn là cột `text` tự do phía backend, nên gặp giá trị lạ là bình
 *    thường; ném lỗi ở đó sẽ làm trắng cả bảng.
 * 2. Mọi khoá trong bảng tra đều **có bản dịch** `forms.options.*`. Tô màu cho một
 *    giá trị không dịch được thì ô đó vẫn hiện enum thô — có màu mà vẫn sai.
 */

import { statusTone, statusTones, subjectStatusTones } from "@/utils/status/statusTone";
import { initializeAppI18n } from "@/locales";
import { statusOptionKey } from "@/utils/status/statusMatch";
import { describe, expect, it } from "vitest";

/** Trạng thái ở `GET /api/meta/enums` (`ApiEnumVocabulary` của backend). */
const BACKEND_STATUS_VOCABULARIES = {
  loads: ["DRAFT", "OPEN", "PENDING", "ASSIGNED", "DISPATCHED", "PICKED_UP", "IN_TRANSIT", "DELIVERED", "COMPLETED", "CANCELLED"],
  trips: ["PLANNED", "ACTIVE", "IN_PROGRESS", "COMPLETED", "CANCELLED"],
  trucks: ["AVAILABLE", "IN_USE", "MAINTENANCE", "OUT_OF_SERVICE"],
  drivers: ["ACTIVE", "ON_LEAVE", "TERMINATED", "INACTIVE"],
  invoices: ["DRAFT", "ISSUED", "SENT", "PARTIALLY_PAID", "PAID", "CANCELLED", "PENDING_APPROVAL", "APPROVED", "REJECTED"],
} as const;

describe("statusTone — ánh xạ giá trị sang tone", () => {
  it("trả về tone đã khai cho giá trị đã biết", () => {
    expect(statusTone("delivered")).toBe("success");
    expect(statusTone("dispatched")).toBe("processing");
    expect(statusTone("partially_paid")).toBe("warning");
    expect(statusTone("failed")).toBe("error");
    expect(statusTone("draft")).toBe("neutral");
  });

  it("tra theo cặp đối tượng và trạng thái: cùng chữ ACTIVE nhưng khác nghĩa", () => {
    expect(statusTone("ACTIVE", "trips")).toBe("processing");
    expect(statusTone("ACTIVE", "customers")).toBe("success");
    expect(statusTone("OUT_OF_SERVICE", "trucks")).toBe("neutral");
    expect(statusTone("OUT_OF_SERVICE")).toBe("error");
    expect(statusTone("SUSPENDED", "drivers")).toBe("error");
    expect(statusTone("EXPIRED", "expiry")).toBe("error");
  });

  it("đã hủy là xám ở mọi đối tượng, đỏ chỉ dành cho sự cố và quá hạn", () => {
    for (const subject of [undefined, ...Object.keys(subjectStatusTones), "payments"]) {
      expect(statusTone("CANCELLED", subject)).toBe("neutral");
    }
  });

  it("tên đối tượng lạ hoặc trùng tên có sẵn của object vẫn dùng bảng chung", () => {
    expect(statusTone("active", "toString")).toBe("success");
    expect(statusTone("constructor", "loads")).toBe("neutral");
  });

  it("chuẩn hoá hoa/thường và khoảng trắng", () => {
    // Cố ý so với tone **khác neutral**: nếu chỉ thử "Draft" thì test vẫn xanh kể cả
    // khi hàm không hề chuẩn hoá, vì giá trị lạ nào cũng rơi về neutral.
    expect(statusTone("Delivered")).toBe("success");
    expect(statusTone("DELIVERED")).toBe("success");
    expect(statusTone("  delivered  ")).toBe("success");
    expect(statusTone("Partially_Paid")).toBe("warning");
    expect(statusTone("FAILED")).toBe("error");
  });

  it("trả neutral cho giá trị chưa biết thay vì ném lỗi", () => {
    expect(statusTone("brand_new_status")).toBe("neutral");
    expect(statusTone("")).toBe("neutral");
    expect(statusTone("   ")).toBe("neutral");
  });

  it("trả neutral cho mọi giá trị không phải chuỗi", () => {
    // Backend trả `null` cho cột trạng thái chưa gán; ô đó vẫn phải render được.
    for (const value of [undefined, null, 42, 0, true, false, {}, [], () => {}]) {
      expect(statusTone(value)).toBe("neutral");
    }
  });

  it("phủ hết từ vựng của các enum trạng thái phía backend", () => {
    const missing = Object.entries(BACKEND_STATUS_VOCABULARIES).flatMap(([subject, values]) =>
      values
        .filter((value) => !Object.hasOwn(subjectStatusTones[subject as keyof typeof BACKEND_STATUS_VOCABULARIES], value.toLowerCase()))
        .map((value) => `${subject}: ${value}`),
    );
    expect(missing).toEqual([]);
  });

  it.each(["vi", "en", "ja"])("mọi trạng thái backend công bố đều có chữ (%s)", async (locale) => {
    const i18n = await initializeAppI18n({ locale, fallbackLocale: locale });
    const missing = Object.values(BACKEND_STATUS_VOCABULARIES)
      .flat()
      .filter((value) => !i18n.exists(statusOptionKey(value)));
    expect(missing).toEqual([]);
  });

  it("mọi tone đều có bản dịch forms.options.*", async () => {
    const i18n = await initializeAppI18n({ locale: "en", fallbackLocale: "en" });
    const options =
      (i18n.getResourceBundle("en", "translation") as
        | { forms?: { options?: Record<string, string> } }
        | undefined)?.forms?.options ?? {};

    // Lọc ra danh sách thiếu rồi so với mảng rỗng để thông báo lỗi nêu đúng giá trị
    // nào thiếu, thay vì chỉ "true !== false".
    const missing = Object.keys(statusTones).filter(
      (value) => !Object.hasOwn(options, value),
    );

    expect(missing).toEqual([]);
  });
});

describe("statusTone — tính đơn điệu của bảng", () => {
  it("không có giá trị nào vừa success vừa error", () => {
    const tones = Object.entries(statusTones);
    const successes = new Set(
      tones.filter(([, tone]) => tone === "success").map(([value]) => value),
    );
    const errors = tones
      .filter(([, tone]) => tone === "error")
      .map(([value]) => value);

    expect(errors.filter((value) => successes.has(value))).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { isLegacyDraftInvoice } from "@/features/invoices/utils/invoiceMutability";

describe("isLegacyDraftInvoice — TEST-09 quy tắc khóa sửa hóa đơn", () => {
  it("chỉ hóa đơn nháp chưa định giá/phát hành mới được sửa trực tiếp", () => {
    expect(isLegacyDraftInvoice({ status: "draft" })).toBe(true);
    expect(isLegacyDraftInvoice({ status: "DRAFT" })).toBe(true);
  });

  it.each([
    [{ status: "ISSUED" }],
    [{ status: "PAID" }],
    [{ status: "DRAFT", ratingSnapshotId: "r-1" }],
    [{ status: "DRAFT", invoicePurpose: "CORRECTION" }],
    [{ status: "DRAFT", billingChainId: "c-1" }],
    [null],
    ["DRAFT"],
    [{}],
  ])("khóa sửa: %j", (value) => {
    expect(isLegacyDraftInvoice(value)).toBe(false);
  });
});

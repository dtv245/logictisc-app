import { describe, expect, it } from "vitest";

import { numberInputFormat } from "@/utils/forms/numberInputFormat";

const vi = numberInputFormat("vi");
const viInteger = numberInputFormat("vi", true);
const en = numberInputFormat("en");

describe("numberInputFormat", () => {
  it("dùng lại cùng một bộ hàm cho mỗi ngôn ngữ", () => {
    expect(numberInputFormat("vi")).toBe(vi);
    expect(numberInputFormat("vi-VN")).toBe(vi);
    expect(numberInputFormat("ja")).toBe(en);
  });

  it.each([
    [undefined, ""],
    ["", ""],
    [0, "0"],
    [1500000, "1.500.000"],
    ["1234.5", "1.234,5"],
    [-20000, "-20.000"],
    ["abc", "abc"],
  ])("hiện %j theo tiếng Việt", (value, expected) => {
    expect(vi.formatter(value)).toBe(expected);
  });

  it("hiện theo dấu phẩy hàng nghìn khi giao diện là tiếng Anh", () => {
    expect(en.formatter("1234567.89")).toBe("1,234,567.89");
  });

  it.each([
    ["1.500.000", "1500000"],
    ["1.234,5", "1234.5"],
    // Đang gõ dở: chưa có chữ số sau dấu phẩy.
    ["12,", "12."],
    [",5", "0.5"],
    // Xóa lùi một chữ số của "1.234".
    ["1.23", "123"],
    // Gõ thêm một chữ số vào "1.234".
    ["1.2345", "12345"],
    // Quen tay gõ dấu chấm làm dấu thập phân.
    ["0.5", "0.5"],
    ["12.5", "12.5"],
    // Dán số viết kiểu Mỹ hoặc số thô.
    ["1,234.56", "1234.56"],
    ["1234.56", "1234.56"],
    // Lỡ gõ thừa dấu chấm sau phần thập phân.
    ["12,5.", "12.5"],
    ["1.234,5.", "1234.5"],
    ["1.234 kg", "1234"],
    ["-1.234,5", "-1234.5"],
    ["", ""],
  ])("đọc %j theo tiếng Việt thành %j", (text, expected) => {
    expect(vi.parser(text)).toBe(expected);
  });

  it.each([
    ["1.500.000", "1500000"],
    // Tiền không có phần lẻ: dấu nào đứng trước ba chữ số cũng là hàng nghìn.
    ["1,500", "1500"],
    ["1,500,000", "1500000"],
    ["1.2", "12"],
    ["1.500,5", "1500.5"],
    ["1500.5", "1500.5"],
  ])("ô số nguyên đọc %j thành %j", (text, expected) => {
    expect(viInteger.parser(text)).toBe(expected);
  });

  it.each([
    ["1,234.5", "1234.5"],
    ["1,234,567", "1234567"],
    ["1.234,56", "1234.56"],
    ["0,5", "0.5"],
  ])("đọc %j theo tiếng Anh thành %j", (text, expected) => {
    expect(en.parser(text)).toBe(expected);
  });
});

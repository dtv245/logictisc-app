/**
 * Cách viết số trong ô nhập: tiếng Việt "1.234,5", ngôn ngữ khác "1,234.5".
 *
 * `InputNumber` định dạng lại mỗi khi `formatter` đổi, nên các hàm ở đây được tạo
 * một lần cho mỗi ngôn ngữ và dùng lại.
 */

export interface NumberInputFormat {
  formatter: (value: string | number | undefined) => string;
  parser: (text: string | undefined) => string;
}

const escape = (mark: string) => `\\${mark}`;

const createFormat = (decimalMark: "." | ",", integerOnly: boolean): NumberInputFormat => {
  const groupMark = decimalMark === "." ? "," : ".";
  // Số viết theo kiểu của ngôn ngữ kia, thường do dán vào: "1,234.56" khi đang dùng tiếng Việt.
  const otherStyle = new RegExp(`^\\d{1,3}(${escape(decimalMark)}\\d{3})+${escape(groupMark)}\\d+$`);

  /** Vị trí dấu thập phân trong chuỗi người dùng gõ, `-1` nếu mọi dấu chỉ để tách hàng nghìn. */
  const decimalIndex = (text: string): number => {
    if (otherStyle.test(text)) return text.lastIndexOf(groupMark);

    const decimals = text.split(decimalMark).length - 1;
    if (decimals === 1) {
      const index = text.indexOf(decimalMark);
      // Ô chỉ nhận số nguyên: "1,500" là một nghìn rưỡi, không phải một phẩy năm.
      return integerOnly && text.length - index === 4 ? -1 : index;
    }
    if (decimals > 1 || text.split(groupMark).length !== 2) return -1;

    // Chỉ có một dấu tách nghìn: nhận ra trường hợp nó được gõ hoặc dán thay cho dấu thập phân.
    const [before = "", after = ""] = text.split(groupMark);
    const typedAsDecimal =
      before === "" || before === "0" ||
      (before.length > 3 && after.length !== 3) ||
      (!integerOnly && after.length === 1);
    return typedAsDecimal ? before.length : -1;
  };

  return {
    formatter: (value) => {
      const text = value === undefined || value === null ? "" : String(value);
      const match = /^(-?)(\d+)(?:\.(\d*))?$/.exec(text);
      if (!match) return text;
      const [, sign = "", integer = "", fraction] = match;
      const grouped = integer.replace(/\B(?=(\d{3})+$)/g, groupMark);
      return `${sign}${grouped}${fraction ? `${decimalMark}${fraction}` : ""}`;
    },
    parser: (text) => {
      const raw = (text ?? "").trim();
      const sign = raw.startsWith("-") ? "-" : "";
      const digits = raw.replace(/[^\d.,]/g, "");
      const index = decimalIndex(digits);
      const plain = (part: string) => part.replace(/\D/g, "");
      if (index < 0) return `${sign}${plain(digits)}`;
      return `${sign}${plain(digits.slice(0, index)) || "0"}.${plain(digits.slice(index + 1))}`;
    },
  };
};

const FORMATS = {
  vi: { integer: createFormat(",", true), decimal: createFormat(",", false) },
  other: { integer: createFormat(".", true), decimal: createFormat(".", false) },
};

export const numberInputFormat = (language: string, integerOnly = false): NumberInputFormat => {
  const formats = language.startsWith("vi") ? FORMATS.vi : FORMATS.other;
  return integerOnly ? formats.integer : formats.decimal;
};

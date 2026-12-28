import { InputNumber, type InputNumberProps, Space } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { numberInputFormat } from "@/utils/forms/numberInputFormat";

export interface NumberInputProps
  extends Omit<InputNumberProps, "addonAfter" | "addonBefore" | "decimalSeparator" | "formatter" | "parser"> {
  /** Đơn vị đứng sau ô, ví dụ "kg", "m³", "km". */
  unit?: ReactNode;
}

/** Ô nhập số viết theo ngôn ngữ đang dùng: tiếng Việt tách hàng nghìn bằng dấu chấm. */
export const NumberInput = ({ precision, style, unit, ...props }: NumberInputProps) => {
  const { i18n } = useTranslation();
  const { formatter, parser } = numberInputFormat(i18n.language, precision === 0);
  // `props` đi thẳng vào ô nhập để `Form.Item` gắn được id, value và onChange.
  const input = (
    <InputNumber
      changeOnBlur={false}
      controls={false}
      {...props}
      formatter={formatter}
      parser={parser}
      precision={precision}
      style={{ width: "100%", ...style }}
    />
  );
  if (unit === undefined) return input;

  return (
    <Space.Compact block>
      {input}
      <Space.Addon style={{ whiteSpace: "nowrap" }}>{unit}</Space.Addon>
    </Space.Compact>
  );
};

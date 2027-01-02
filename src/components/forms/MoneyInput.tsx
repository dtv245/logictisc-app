import { DEFAULT_CURRENCY } from "@/constants/currency";
import { NumberInput, type NumberInputProps } from "@/components/forms/NumberInput";
import { currencyFractionDigits } from "@/utils/formatters/money";

export interface MoneyInputProps extends Omit<NumberInputProps, "unit"> {
  /** Mã tiền của ô; cũng quyết định số chữ số thập phân. */
  currency?: string | null;
  /** Đơn giá tính trên đơn vị nào, ví dụ "km" thì sau ô hiện "VND/km". */
  per?: string;
}

/** Ô nhập tiền dùng chung cho mọi form (không kẹp ngầm `min`, kiểm tra qua `rules`). */
export const MoneyInput = ({ currency, per, precision, ...props }: MoneyInputProps) => {
  const code = currency || DEFAULT_CURRENCY;

  return (
    <NumberInput
      {...props}
      precision={precision ?? currencyFractionDigits(code)}
      unit={per ? `${code}/${per}` : code}
    />
  );
};

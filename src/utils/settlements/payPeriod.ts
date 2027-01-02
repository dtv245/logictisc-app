/** Dựng sẵn kỳ lương kế tiếp và dò kỳ chồng ngày. Ngày là chuỗi `YYYY-MM-DD` nên so sánh được trực tiếp. */
import dayjs from "dayjs";

import type { CreatePayPeriodPayload, PayPeriodView } from "@/types/settlements/settlement.dto";

const DAY = "YYYY-MM-DD";

type PeriodDraft = Pick<CreatePayPeriodPayload, "endDate" | "periodCode" | "startDate">;
type PeriodDays = Pick<PayPeriodView, "endDate" | "startDate">;

/** Kỳ bắt đầu từ `startDate` tới hết tháng đó, mã dạng `2027-01`; mã đã có thì thêm số thứ tự. */
export const payPeriodFrom = (startDate: string, periods: readonly Pick<PayPeriodView, "periodCode">[]): PeriodDraft => {
  const start = dayjs(startDate);
  const month = start.format("YYYY-MM");
  const codes = new Set(periods.map(({ periodCode }) => periodCode));
  let periodCode = month;
  for (let index = 2; codes.has(periodCode); index += 1) periodCode = `${month}-${index}`;
  return { endDate: start.endOf("month").format(DAY), periodCode, startDate: start.format(DAY) };
};

/** Kỳ nối ngay sau kỳ cuối cùng; chưa có kỳ nào thì lấy tháng sau của hôm nay. */
export const nextPayPeriod = (periods: readonly PayPeriodView[], today = dayjs()): PeriodDraft => {
  const lastDay = periods.map(({ endDate }) => endDate).sort().at(-1);
  const start = lastDay ? dayjs(lastDay).add(1, "day") : today.add(1, "month").startOf("month");
  return payPeriodFrom(start.format(DAY), periods);
};

/** Kỳ đầu tiên có ngày chung với khoảng `startDate` đến `endDate`. */
export const findOverlap = <T extends PeriodDays>({ endDate, startDate }: PeriodDays, periods: readonly T[]) =>
  periods.find((period) => startDate <= period.endDate && endDate >= period.startDate);

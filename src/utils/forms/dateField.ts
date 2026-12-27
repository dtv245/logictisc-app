/** Ô ngày dùng chung: người dùng thấy DD/MM/YYYY, form giữ chuỗi theo hợp đồng backend. */
import dayjs, { type Dayjs } from "dayjs";

export const DATE_DISPLAY_FORMAT = "DD/MM/YYYY";
export const DATE_TIME_DISPLAY_FORMAT = "DD/MM/YYYY HH:mm";

const toPickerValue = (value: unknown): Dayjs | undefined => {
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = dayjs.isDayjs(value) ? value : dayjs(String(value));
  return parsed.isValid() ? parsed : undefined;
};

const fieldProps = (serialize: (value: Dayjs) => string) => ({
  getValueProps: (value: unknown) => ({ value: toPickerValue(value) }),
  normalize: (value: unknown) =>
    dayjs.isDayjs(value) && value.isValid() ? serialize(value) : value,
});

/** Gắn vào `Form.Item` bọc `DatePicker` khi backend nhận thời điểm (`OffsetDateTime`). */
export const isoDateFieldProps = fieldProps((value) => value.toISOString());

/** Gắn vào `Form.Item` bọc `DatePicker` khi backend nhận ngày không giờ (`LocalDate`). */
export const localDateFieldProps = fieldProps((value) => value.format("YYYY-MM-DD"));

/**
 * Gắn vào `Form.Item` bọc `DatePicker` khi backend nhận thời điểm nhưng ý nghĩa là một ngày, ví dụ hạn trả.
 * Ghi 0 giờ UTC để chọn ngày lúc nào, ở múi giờ nào cũng đọc ra đúng ngày đó.
 */
export const calendarDateFieldProps = {
  getValueProps: (value: unknown) => ({ value: toPickerValue(typeof value === "string" ? value.slice(0, 10) : value) }),
  normalize: (value: unknown) =>
    dayjs.isDayjs(value) && value.isValid() ? `${value.format("YYYY-MM-DD")}T00:00:00Z` : value,
};

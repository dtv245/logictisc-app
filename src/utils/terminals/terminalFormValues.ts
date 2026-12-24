/** Chuyển bến bãi giữa bản ghi backend và ô nhập: quốc gia theo tên, giờ mở cửa theo `Dayjs`. */
import dayjs from "dayjs";

import type { AddressCatalog } from "@/types/address/addressCatalog.types";
import type { CreateTerminalRequest, Terminal, TerminalType } from "@/types/terminals/terminal.types";

const TIME_FORMAT = "HH:mm:ss";

const text = (value: unknown) => String(value ?? "").trim();
const optionalText = (value: unknown) => text(value) || null;
const optionalNumber = (value: unknown) => (typeof value === "number" ? value : null);

/** Backend nhận `LocalTime` dạng "HH:mm:ss". */
const toLocalTime = (value: unknown) =>
  dayjs.isDayjs(value) ? value.format(TIME_FORMAT) : optionalText(value);

const toTimeValue = (value: unknown) => {
  if (typeof value !== "string" || value === "") return undefined;
  const parsed = dayjs(`1970-01-01T${value}`);
  return parsed.isValid() ? parsed : undefined;
};

/** Backend lưu mã quốc gia hai chữ, khối địa chỉ hiện tên. */
export const countryDisplayName = (catalog: AddressCatalog | null, country: unknown): unknown =>
  catalog?.resolveCountry(country)?.value ?? country;

export const toTerminalFormValues = (
  terminal: Partial<Terminal>,
  catalog: AddressCatalog | null,
): Record<string, unknown> => {
  const { address } = terminal;
  return {
    name: terminal.name,
    code: terminal.code,
    countryCode: terminal.countryCode,
    type: terminal.type,
    notes: terminal.notes,
    addressLine1: terminal.addressLine1 ?? address?.line1,
    addressLine2: terminal.addressLine2 ?? address?.line2,
    addressCity: terminal.addressCity ?? address?.city,
    addressState: terminal.addressState ?? address?.state,
    addressZipCode: terminal.addressZipCode ?? address?.zipCode,
    addressCountry: countryDisplayName(
      catalog,
      terminal.addressCountry ?? address?.country ?? terminal.countryCode,
    ),
    latitude: terminal.latitude,
    longitude: terminal.longitude,
    workingHoursOpen: toTimeValue(terminal.workingHoursOpen),
    workingHoursClose: toTimeValue(terminal.workingHoursClose),
  };
};

export const toTerminalRequest = (
  values: Record<string, unknown>,
  addressCountry: string,
): CreateTerminalRequest => ({
  name: text(values.name),
  code: text(values.code).toUpperCase(),
  countryCode: text(values.countryCode).toUpperCase(),
  type: values.type as TerminalType,
  notes: optionalText(values.notes),
  addressLine1: text(values.addressLine1),
  addressLine2: optionalText(values.addressLine2),
  addressCity: text(values.addressCity),
  addressState: text(values.addressState),
  addressZipCode: text(values.addressZipCode),
  addressCountry,
  latitude: optionalNumber(values.latitude),
  longitude: optionalNumber(values.longitude),
  workingHoursOpen: toLocalTime(values.workingHoursOpen),
  workingHoursClose: toLocalTime(values.workingHoursClose),
});

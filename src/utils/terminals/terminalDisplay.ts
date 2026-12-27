/** Loại kho bãi, giờ mở cửa và tọa độ viết cho người đọc. */
import type { TFunction } from "i18next";

import type { ApiError } from "@/types/api.types";
import type { Terminal, TerminalType } from "@/types/terminals/terminal.types";
import { placeName } from "@/utils/loads/loadListRow";
import { isValidCoordinatePair } from "@/utils/tms-flow/mapbox";

export const TERMINAL_TYPES = [
  "SEA_PORT", "RAIL_TERMINAL", "INLAND_DEPOT", "AIR_CARGO", "BORDER_CROSSING",
] as const satisfies readonly TerminalType[];

export const terminalTypeLabel = (type: string | null | undefined, t: TFunction): string =>
  type ? t(`terminals.types.${type.toUpperCase()}`, { defaultValue: type }) : "—";

type Hours = Pick<Terminal, "workingHoursClose" | "workingHoursOpen">;

/** "07:00:00" thành "07:00"; thiếu một đầu thì coi như chưa có giờ mở cửa. */
export const terminalHours = ({ workingHoursClose, workingHoursOpen }: Hours): { close: string; open: string } | null =>
  workingHoursOpen && workingHoursClose
    ? { close: workingHoursClose.slice(0, 5), open: workingHoursOpen.slice(0, 5) }
    : null;

/** Kho đóng cửa sau nửa đêm có giờ đóng nhỏ hơn giờ mở. Hai giờ bằng nhau là mở cả ngày. */
export const isOpenAt = (hours: { close: string; open: string }, time: string): boolean => {
  const { close, open } = hours;
  if (open === close) return true;
  return open < close ? time >= open && time <= close : time >= open || time <= close;
};

export const hasCoordinates = <T extends Pick<Terminal, "latitude" | "longitude">>(
  terminal: T,
): terminal is T & { latitude: number; longitude: number } =>
  isValidCoordinatePair(terminal.latitude, terminal.longitude);

export const terminalAddress = (terminal: Terminal): string =>
  placeName(
    terminal.addressLine1,
    terminal.addressLine2,
    terminal.addressCity,
    terminal.addressState,
    terminal.addressZipCode,
  );

/** Backend lưu mã quốc gia hai chữ; mã lạ thì để nguyên. */
export const countryName = (code: string | null | undefined, locale: string): string => {
  if (!code) return "";
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
};

/** Mã là trường duy nhất của kho bãi không được trùng, nên xung đột 409 luôn là trùng mã. */
export const isTerminalCodeTaken = (error: ApiError): boolean =>
  error.statusCode === 409 || error.code === "CONFLICT";

export const terminalFieldErrors = (error: ApiError, t: TFunction): Record<string, string[]> =>
  isTerminalCodeTaken(error) ? { code: [t("terminals.form.codeTaken")] } : {};

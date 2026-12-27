/** Cách ghi tài xế trên mọi màn: tên, chữ trên ảnh đại diện và các giá trị tình trạng của backend. */
import type { DriverAvailability, DriverDirectoryItem } from "@/types/drivers/driver-profile.types";

/** Khả năng nhận chuyến, dùng cho hàng tab. */
export const DRIVER_AVAILABILITIES = [
  "AVAILABLE", "ON_TRIP", "OFF_DUTY", "ON_LEAVE", "SUSPENDED",
] as const satisfies readonly DriverAvailability[];

/** Tình trạng nhân sự, đúng danh sách ở `GET /api/meta/enums`. */
export const DRIVER_STATUSES = ["ACTIVE", "INACTIVE", "ON_LEAVE", "TERMINATED"] as const;

type DriverName = Partial<Pick<DriverDirectoryItem, "email" | "firstName" | "lastName">>;

/** `firstName` là họ và tên đệm, `lastName` là tên. */
export const driverName = ({ email, firstName, lastName }: DriverName): string =>
  [firstName?.trim(), lastName?.trim()].filter(Boolean).join(" ") || email?.trim() || "—";

/** Người Việt gọi nhau bằng tên, nên ảnh đại diện ghi chữ đầu của tên: Nguyễn Văn An là "A". */
export const driverInitial = (driver: DriverName): string => {
  const givenName = driverName(driver).split(/\s+/u).at(-1) ?? "";
  return (Array.from(givenName)[0] ?? "?").toLocaleUpperCase("vi");
};

/** Ảnh đại diện của tài xế: chữ đầu của tên trên nền xanh nhạt. */
import { Avatar } from "antd";

import type { DriverDirectoryItem } from "@/types/drivers/driver-profile.types";
import { driverInitial } from "@/utils/drivers/driverDisplay";

interface DriverAvatarProps {
  driver: Pick<DriverDirectoryItem, "firstName" | "lastName">;
  size?: number;
}

export const DriverAvatar = ({ driver, size = 32 }: DriverAvatarProps) => (
  <Avatar aria-hidden="true" className="driver-avatar" size={size} style={{ fontSize: Math.round(size * 0.44) }}>
    {driverInitial(driver)}
  </Avatar>
);

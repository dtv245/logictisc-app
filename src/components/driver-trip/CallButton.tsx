import { Button, type ButtonProps } from "antd";
import { Phone } from "lucide-react";

interface CallButtonProps extends Omit<ButtonProps, "href" | "icon"> {
  phone: string;
}

/** Nút gọi điện, bấm là mở thẳng bàn phím gọi của điện thoại. */
export const CallButton = ({ phone, ...props }: CallButtonProps) => (
  <Button size="large" {...props} href={`tel:${phone.replaceAll(/[^\d+]/gu, "")}`} icon={<Phone />} />
);

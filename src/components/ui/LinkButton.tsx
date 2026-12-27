/** Nút dẫn sang trang khác trong app: là link thật, nên mở tab mới và chép địa chỉ được. */
import { Button, type ButtonProps } from "antd";
import type { MouseEvent } from "react";
import { useHref, useLinkClickHandler } from "react-router-dom";

interface LinkButtonProps extends Omit<ButtonProps, "href" | "onClick"> {
  to: string;
}

export const LinkButton = ({ to, ...props }: LinkButtonProps) => {
  const navigateOnClick = useLinkClickHandler<HTMLAnchorElement>(to);
  return (
    <Button
      {...props}
      href={useHref(to)}
      onClick={(event) => navigateOnClick(event as MouseEvent<HTMLAnchorElement>)}
    />
  );
};

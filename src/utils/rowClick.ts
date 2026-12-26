import type { MouseEvent } from "react";

const INTERACTIVE = "a, button, input, label, [role='button']";

/**
 * Người dùng bấm vào chính dòng, không phải vào link hay nút trong dòng, không phải vào
 * hộp xác nhận mà nút trong dòng mở ra, và không phải đang bôi đen chữ để chép.
 */
export const isPlainRowClick = ({ currentTarget, target }: MouseEvent<HTMLElement>): boolean =>
  target instanceof Element
  && currentTarget.contains(target)
  && !target.closest(INTERACTIVE)
  && !window.getSelection()?.toString();

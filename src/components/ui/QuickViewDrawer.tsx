/**
 * Ngăn bên phải, rộng 480, hoặc 960 khi chứa bảng (điện thoại thì đầy màn).
 * antd lo phần đóng bằng Esc và giữ focus trong ngăn.
 */
import { Drawer, Flex, Typography } from "antd";
import { useLayoutEffect, type ReactNode } from "react";

interface QuickViewDrawerProps {
  children: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  open: boolean;
  /** Nhãn trạng thái cạnh tên. */
  tag?: ReactNode;
  title: string;
  /** Ngăn rộng, cho nội dung có bảng. */
  wide?: boolean;
}

export const QuickViewDrawer = ({
  children,
  footer,
  onClose,
  open,
  tag,
  title,
  wide = false,
}: QuickViewDrawerProps) => {
  // antd chỉ trả focus sau khi trượt xong, nên nhấn Esc lúc ngăn còn đang mở là mất chỗ đứng.
  useLayoutEffect(() => {
    if (!open) return;
    const opener = document.activeElement;
    return () => {
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <Drawer
      className="quick-view-drawer"
      destroyOnHidden
      footer={
        footer ? (
          <Flex align="center" className="quick-view-drawer__footer" gap={8} justify="space-between" wrap>
            {footer}
          </Flex>
        ) : null
      }
      onClose={onClose}
      open={open}
      rootClassName="quick-view-drawer-root"
      title={
        <Flex align="center" gap={8}>
          <Typography.Text ellipsis={{ tooltip: title }} strong>
            {title}
          </Typography.Text>
          {tag}
        </Flex>
      }
      width={wide ? "min(960px, 100vw)" : "min(480px, 100vw)"}
    >
      {children}
    </Drawer>
  );
};

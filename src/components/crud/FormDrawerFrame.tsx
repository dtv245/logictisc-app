/**
 * Khung ngăn tạo/sửa rộng 680px từ mép phải (mục 6.3 / C-02).
 * Dưới 768px tràn hết màn một cột. Thân cuộn, đầu và chân ngăn đứng yên.
 * Trả tiêu điểm về nút đã mở khi đóng; hỗ trợ Escape và bấm nền tối qua `onClose`.
 */
import { Drawer, Typography } from "antd";
import { useLayoutEffect, type ReactNode } from "react";

interface FormDrawerFrameProps {
  children: ReactNode;
  footer: ReactNode;
  onClose: () => void;
  open?: boolean;
  subtitle?: ReactNode;
  testId?: string;
  title: ReactNode;
}

export const FormDrawerFrame = ({
  children,
  footer,
  onClose,
  open = true,
  subtitle,
  testId,
  title,
}: FormDrawerFrameProps) => {
  useLayoutEffect(() => {
    if (!open) return;
    const opener = document.activeElement;
    return () => {
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <Drawer
      className="form-drawer"
      destroyOnHidden
      footer={<div className="form-drawer__footer">{footer}</div>}
      keyboard
      maskClosable
      onClose={onClose}
      open={open}
      rootClassName="form-drawer-root"
      title={
        <div className="form-drawer__title">
          <Typography.Text strong>{title}</Typography.Text>
          {subtitle ? <Typography.Text className="form-drawer__subtitle" type="secondary">{subtitle}</Typography.Text> : null}
        </div>
      }
      width="min(680px, 100vw)"
    >
      <div className="form-drawer__body" data-testid={testId}>
        {children}
      </div>
    </Drawer>
  );
};

/** Một cột bên của màn Điều phối: đầu cột, thân tự cuộn, chân đứng yên. Thu lại thành dải 56 có nút mở. */
import { Badge, Button, Typography } from "antd";
import { PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { useWorkspace } from "@/components/tms-flow/WorkspaceContext";
import type { PanelSide } from "@/hooks/tms-flow/useWorkspacePanels";

const ICONS = {
  detail: { close: <PanelRightClose />, open: <PanelRightOpen /> },
  list: { close: <PanelLeftClose />, open: <PanelLeftOpen /> },
} as const satisfies Record<PanelSide, unknown>;

interface SidePanelProps {
  /** Số trên dải thu gọn. */
  badge?: number;
  children: ReactNode;
  /** Câu đếm cạnh tên cột, ví dụ "8 đơn". */
  count?: string;
  footer?: ReactNode;
  icon: ReactNode;
  side: PanelSide;
  testId?: string;
  title: string;
}

export const SidePanel = ({ badge, children, count, footer, icon, side, testId, title }: SidePanelProps) => {
  const { t } = useTranslation();
  const { close, isOpen, isStacked, move, open } = useWorkspace().panels;
  const panelRef = useRef<HTMLElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  const isShown = isOpen(side);
  const latestRef = useRef({ isShown, isStacked });
  useEffect(() => {
    latestRef.current = { isShown, isStacked };
  });

  // Cột vừa đổi thì con trỏ bàn phím đi theo; màn xếp dọc thì cuộn tới phần vừa chọn.
  useEffect(() => {
    if (move?.side !== side) return;
    if (!latestRef.current.isShown) {
      openRef.current?.focus();
      return;
    }
    panelRef.current?.focus({ preventScroll: true });
    if (latestRef.current.isStacked) panelRef.current?.scrollIntoView?.({ block: "start" });
  }, [move, side]);

  return (
    <section
      aria-label={title}
      className={`side-panel side-panel--${side}${isShown ? "" : " side-panel--collapsed"}`}
      data-testid={testId}
      ref={panelRef}
      tabIndex={-1}
    >
      {isShown ? (
        <header className="side-panel__header">
          <Typography.Title level={3}>{title}</Typography.Title>
          {count ? <span className="side-panel__count">{count}</span> : null}
          {isStacked ? null : (
            <Button
              aria-label={t("dispatchBoard.panel.close", { name: title })}
              icon={ICONS[side].close}
              onClick={() => close(side)}
              size="small"
              title={t("dispatchBoard.panel.close", { name: title })}
              type="text"
            />
          )}
        </header>
      ) : (
        <div className="side-panel__strip">
          <Button
            aria-label={t("dispatchBoard.panel.open", { name: title })}
            icon={ICONS[side].open}
            onClick={() => open(side)}
            ref={openRef}
            title={t("dispatchBoard.panel.open", { name: title })}
            type="text"
          />
          <span aria-hidden="true" className="side-panel__icon">{icon}</span>
          {badge ? <Badge aria-hidden="true" color="var(--color-primary)" count={badge} /> : null}
        </div>
      )}
      <div className="side-panel__body" hidden={!isShown}>{children}</div>
      {footer && isShown ? <footer className="side-panel__footer">{footer}</footer> : null}
    </section>
  );
};

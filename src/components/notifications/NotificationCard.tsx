import {
  ArrowRightOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  InfoCircleOutlined,
  ThunderboltOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { Button, Tag } from "antd";
import type { MouseEvent, ReactNode } from "react";

import { StatusTag } from "@/components/ui/StatusTag";
import type {
  NotificationRecord,
  NotificationSeverity,
  TriagedNotification,
} from "@/types/notifications/notificationTriage.types";
import { formatTmsDateTime } from "@/utils/tms-flow/presentation";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";

const SEVERITY_ICON_MAP: Record<NotificationSeverity, ReactNode> = {
  critical: <ExclamationCircleOutlined />,
  high: <WarningOutlined />,
  medium: <ThunderboltOutlined />,
  info: <InfoCircleOutlined />,
};

interface NotificationCardProps {
  handleOpenTarget: (href: string) => void;
  handleSecondaryClick: (event: MouseEvent<HTMLElement>, href: string) => void;
  item: TriagedNotification;
  linkedShipment: TmsShipmentView | undefined;
  notification: NotificationRecord;
}

/** Một thông báo kèm mức độ, lô liên quan và nút xử lý. */
export const NotificationCard = ({
  handleOpenTarget,
  handleSecondaryClick,
  item,
  linkedShipment,
  notification,
}: NotificationCardProps) => (
  <article
    className={`notification-card notification-card--${item.severity} ${!notification.isRead ? "is-unread" : ""}`}
    onClick={() => handleOpenTarget(item.targetHref)}
  >
    <div className="notification-card__top">
      <div className="notification-card__badges">
        <span
          className={`notification-card__severity-icon notification-card__severity-icon--${item.severity}`}
          aria-hidden="true"
        >
          {SEVERITY_ICON_MAP[item.severity]}
        </span>
        <StatusTag
          label={item.severityLabel}
          tone={item.severityTone}
        />
        <Tag>{item.categoryLabel}</Tag>
        {linkedShipment ? (
          <Tag color="purple">
            Lô #{linkedShipment.number} · {linkedShipment.originCity} →{" "}
            {linkedShipment.destinationCity}
          </Tag>
        ) : null}
        {!notification.isRead ? (
          <span className="notification-card__unread-dot">
            Chưa đọc
          </span>
        ) : (
          <span className="notification-card__read-label">
            <CheckCircleOutlined /> Đã đọc
          </span>
        )}
      </div>

      <time
        className="notification-card__time"
        dateTime={notification.createdDate}
      >
        {formatTmsDateTime(notification.createdDate)}
      </time>
    </div>

    <div className="notification-card__body">
      <h2 className="notification-card__title">
        {notification.title}
      </h2>
      <p className="notification-card__message">
        {notification.message}
      </p>
    </div>

    <div className="notification-card__context">
      <div className="notification-card__context-info">
        <span className="notification-card__context-screen">
          Điểm xử lý: {item.screenLabel}
        </span>
        <span className="notification-card__context-issue">
          {item.issueSummary}
        </span>
      </div>

      <div className="notification-card__context-actions">
        {item.secondaryHref && item.secondaryLabel ? (
          <Button
            size="small"
            onClick={(event) =>
              handleSecondaryClick(event, item.secondaryHref!)
            }
          >
            {item.secondaryLabel}
          </Button>
        ) : null}
        <Button
          type={
            item.severity === "critical" ||
            item.severity === "high"
              ? "primary"
              : "default"
          }
          danger={item.severity === "critical"}
          size="small"
          icon={<ArrowRightOutlined />}
          onClick={(event) => {
            event.stopPropagation();
            handleOpenTarget(item.targetHref);
          }}
        >
          {item.actionLabel}
        </Button>
      </div>
    </div>
  </article>
);

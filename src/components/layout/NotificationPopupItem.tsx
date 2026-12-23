import { ArrowRightOutlined } from "@ant-design/icons";
import { Button, Flex, Space, Tag, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import type {
  NotificationSeverity,
  TriagedNotification,
} from "@/types/notifications/notificationTriage.types";
import { formatTmsDateTime } from "@/utils/tms-flow/presentation";

const POPUP_SEVERITY_STYLES: Record<
  NotificationSeverity,
  {
    borderColor: string;
    unreadBg: string;
    readBg: string;
    dotColor: string;
    actionColor: string;
  }
> = {
  critical: {
    borderColor: "#e5484d",
    unreadBg: "rgba(229, 72, 77, 0.08)",
    readBg: "rgba(229, 72, 77, 0.02)",
    dotColor: "#e5484d",
    actionColor: "#b91c1c",
  },
  high: {
    borderColor: "#d97706",
    unreadBg: "rgba(217, 119, 6, 0.08)",
    readBg: "rgba(217, 119, 6, 0.02)",
    dotColor: "#d97706",
    actionColor: "#b45309",
  },
  medium: {
    borderColor: "#6a3afe",
    unreadBg: "rgba(106, 58, 254, 0.06)",
    readBg: "transparent",
    dotColor: "#6a3afe",
    actionColor: "#5b21b6",
  },
  info: {
    borderColor: "#0284c7",
    unreadBg: "rgba(2, 132, 199, 0.05)",
    readBg: "transparent",
    dotColor: "#0284c7",
    actionColor: "#0369a1",
  },
};

interface NotificationPopupItemProps {
  triaged: TriagedNotification;
  onOpen: (targetHref?: string) => void;
}

/** Một thông báo trong khung xem nhanh; màu theo mức độ quan trọng. */
export const NotificationPopupItem = ({
  triaged,
  onOpen,
}: NotificationPopupItemProps) => {
  const { t } = useTranslation();
  const { notification: item } = triaged;
  const palette = POPUP_SEVERITY_STYLES[triaged.severity];

  return (
    <article
      data-testid={`notification-popup-item-${item.id}`}
      data-severity={triaged.severity}
      style={{
        padding: "10px 12px",
        background: item.isRead ? palette.readBg : palette.unreadBg,
        border: "1px solid #e2e8f0",
        borderLeft: `4px solid ${palette.borderColor}`,
        borderRadius: 8,
        transition: "border-color 0.15s ease",
      }}
    >
      <Flex
        align="center"
        justify="space-between"
        gap={6}
        wrap="wrap"
        style={{ marginBottom: 4 }}
      >
        <Space size={4} wrap>
          <StatusTag
            label={triaged.severityLabel}
            tone={triaged.severityTone}
          />
          <Tag style={{ marginInlineEnd: 0, fontSize: 11 }}>
            {triaged.categoryLabel}
          </Tag>
          {triaged.linkedShipment ? (
            <Tag
              color="purple"
              style={{ marginInlineEnd: 0, fontSize: 11 }}
            >
              Lô #{triaged.linkedShipment.number}
            </Tag>
          ) : null}
        </Space>
        <Typography.Text
          type="secondary"
          style={{ fontSize: 11, fontVariantNumeric: "tabular-nums" }}
        >
          {formatTmsDateTime(item.createdDate)}
        </Typography.Text>
      </Flex>

      <Flex align="flex-start" justify="space-between" gap={6}>
        <Space size={6} align="start">
          {!item.isRead && (
            <span
              style={{
                width: 7,
                height: 7,
                marginTop: 6,
                borderRadius: "50%",
                backgroundColor: palette.dotColor,
                display: "inline-block",
                flexShrink: 0,
              }}
            />
          )}
          <Button
            type="link"
            onClick={() => onOpen(triaged.targetHref)}
            aria-label={`${item.title} (${t(item.isRead ? "notifications.read" : "notifications.unread")})`}
            style={{
              whiteSpace: "normal",
              height: "auto",
              padding: 0,
              textAlign: "left",
            }}
          >
            <Typography.Text strong={!item.isRead}>
              {item.title}
            </Typography.Text>
          </Button>
        </Space>
      </Flex>

      <Typography.Paragraph
        ellipsis={{ rows: 2 }}
        style={{
          margin: "4px 0 6px 0",
          fontSize: 12,
          color: "#475569",
        }}
      >
        {item.message}
      </Typography.Paragraph>

      <Flex
        align="center"
        justify="space-between"
        gap={6}
        style={{
          paddingTop: 4,
          borderTop: "1px dashed rgba(148, 163, 184, 0.35)",
          fontSize: 11,
        }}
      >
        <span
          style={{
            color: "#64748b",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {triaged.screenLabel}
        </span>
        <Button
          type="link"
          size="small"
          aria-label={`${triaged.actionLabel}: ${item.title}`}
          onClick={() => onOpen(triaged.targetHref)}
          style={{
            color: palette.actionColor,
            fontWeight: 600,
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            flexShrink: 0,
            paddingInline: 0,
          }}
        >
          {triaged.actionLabel} <ArrowRightOutlined />
        </Button>
      </Flex>
    </article>
  );
};

/** Biểu tượng của từng loại thông báo bot Lark gửi được. */
import {
  CarOutlined,
  CheckCircleOutlined,
  DisconnectOutlined,
  DollarOutlined,
  FileDoneOutlined,
  FundOutlined,
  HourglassOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";

import { NOTIFICATION_KINDS } from "@/config/notificationKinds";
import type { LarkBotKind } from "@/types/lark/larkSettings.types";
import type { NotificationEventType } from "@/types/notifications/notifications.types";

const NEW_KIND_ICONS: Readonly<Record<Exclude<LarkBotKind, NotificationEventType>, ReactNode>> = {
  DISPATCH_PROPOSAL_READY: <RobotOutlined />,
  DRIVING_LIMIT_NEAR: <CarOutlined />,
  INVOICE_OVERDUE: <DollarOutlined />,
  LOAD_DELIVERED: <CheckCircleOutlined />,
  LOAD_WITHOUT_TRUCK: <HourglassOutlined />,
  PAYMENT_UNMATCHED: <FundOutlined />,
  POD_MISSING: <FileDoneOutlined />,
  TRUCK_DOCUMENT_EXPIRED: <SafetyCertificateOutlined />,
  TRUCK_SIGNAL_LOST: <DisconnectOutlined />,
};

export const larkBotKindIcon = (kind: LarkBotKind): ReactNode =>
  kind in NEW_KIND_ICONS
    ? NEW_KIND_ICONS[kind as keyof typeof NEW_KIND_ICONS]
    : NOTIFICATION_KINDS[kind as NotificationEventType].icon;

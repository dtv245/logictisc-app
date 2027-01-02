/** Biểu tượng của từng loại thông báo bot Lark gửi được. */
import { Banknote, ChartLine, CircleCheck, FileCheck, Hourglass, ShieldCheck, Sparkles, Truck, Unlink } from "lucide-react";
import type { ReactNode } from "react";

import { NOTIFICATION_KINDS } from "@/config/notificationKinds";
import type { LarkBotKind } from "@/types/lark/larkSettings.types";
import type { NotificationEventType } from "@/types/notifications/notifications.types";

const NEW_KIND_ICONS: Readonly<Record<Exclude<LarkBotKind, NotificationEventType>, ReactNode>> = {
  DISPATCH_PROPOSAL_READY: <Sparkles />,
  DRIVING_LIMIT_NEAR: <Truck />,
  INVOICE_OVERDUE: <Banknote />,
  LOAD_DELIVERED: <CircleCheck />,
  LOAD_WITHOUT_TRUCK: <Hourglass />,
  PAYMENT_UNMATCHED: <ChartLine />,
  POD_MISSING: <FileCheck />,
  TRUCK_DOCUMENT_EXPIRED: <ShieldCheck />,
  TRUCK_SIGNAL_LOST: <Unlink />,
};

export const larkBotKindIcon = (kind: LarkBotKind): ReactNode =>
  kind in NEW_KIND_ICONS
    ? NEW_KIND_ICONS[kind as keyof typeof NEW_KIND_ICONS]
    : NOTIFICATION_KINDS[kind as NotificationEventType].icon;

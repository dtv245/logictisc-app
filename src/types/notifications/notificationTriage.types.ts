import type { StatusTone } from "@/types/status.types";
import type { Notification } from "@/types/notifications/notifications.types";
import type {
  TmsApproval,
  TmsShipmentView,
} from "@/types/tms-flow/tmsFlow.types";

export type NotificationSeverity = "critical" | "high" | "medium" | "info";

export type NotificationFilterMode =
  | "all"
  | "unread"
  | "critical"
  | "high"
  | "medium"
  | "info";

export type NotificationCategory =
  | "load_risk"
  | "load_unassigned"
  | "ai_dispatch"
  | "fleet_tracking"
  | "billing"
  | "settlement"
  | "document"
  | "operations";

export type NotificationRecord = Notification & {
  severity?: string | null;
  priority?: string | null;
  type?: string | null;
  loadId?: string | null;
  shipmentId?: string | null;
  loadNumber?: number | string | null;
  decisionId?: string | null;
  sessionId?: string | null;
  tripId?: string | null;
  truckId?: string | null;
  driverId?: string | null;
  invoiceId?: string | null;
  settlementId?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  actionUrl?: string | null;
};

export interface TriagedNotification {
  notification: NotificationRecord;
  severity: NotificationSeverity;
  severityRank: number;
  severityLabel: string;
  severityTone: StatusTone;
  category: NotificationCategory;
  categoryLabel: string;
  targetHref: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  screenLabel: string;
  actionLabel: string;
  issueSummary: string;
  linkedShipment?: TmsShipmentView;
  linkedApproval?: TmsApproval;
}

export interface NotificationTriageContext {
  shipments: readonly TmsShipmentView[];
  approvals: readonly TmsApproval[];
}

export interface NotificationSeverityCounts {
  all: number;
  unread: number;
  critical: number;
  high: number;
  medium: number;
  info: number;
}

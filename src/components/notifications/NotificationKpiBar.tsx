/** Four KPI buttons of the notification center; each toggles its filter. */
import {
  BellOutlined,
  ClockCircleOutlined,
} from "@ant-design/icons";
import type { Dispatch, SetStateAction } from "react";

import { StatusTag } from "@/components/ui/StatusTag";
import {
  summarizeTriagedNotifications,
} from "@/utils/notifications/notificationTriage";
import type {
  NotificationFilterMode,
} from "@/types/notifications/notificationTriage.types";

export interface NotificationKpiBarProps {
  counts: ReturnType<typeof summarizeTriagedNotifications>;
  totalCount: number;
  filterMode: NotificationFilterMode;
  onFilterModeChange: Dispatch<SetStateAction<NotificationFilterMode>>;
}

export function NotificationKpiBar({ counts, totalCount, filterMode, onFilterModeChange }: NotificationKpiBarProps) {
  return (
    <div className="notification-center__kpis" role="region" aria-label="Tổng quan mức độ quan trọng">
      <button
        type="button"
        aria-pressed={filterMode === "all"}
        className={`notification-center__kpi ${filterMode === "all" ? "is-active" : ""}`}
        onClick={() => onFilterModeChange("all")}
      >
        <span className="notification-center__kpi-top">
          <span>Thông báo trên trang này</span>
          <BellOutlined />
        </span>
        <strong className="notification-center__kpi-value">{counts.all}</strong>
        <span className="notification-center__kpi-hint">
          Tổng toàn hệ thống: {totalCount} thông báo
        </span>
      </button>

      <button
        type="button"
        aria-pressed={filterMode === "critical"}
        className={`notification-center__kpi notification-center__kpi--critical ${filterMode === "critical" ? "is-active" : ""}`}
        onClick={() =>
          onFilterModeChange((prev) => (prev === "critical" ? "all" : "critical"))
        }
      >
        <span className="notification-center__kpi-top">
          <span>Khẩn cấp trên trang này</span>
          <StatusTag label="Khẩn cấp" tone="error" />
        </span>
        <strong className="notification-center__kpi-value">
          {counts.critical}
        </strong>
        <span className="notification-center__kpi-hint">
          Lô hàng quá hạn, sự cố hoặc cảnh báo nghiêm trọng
        </span>
      </button>

      <button
        type="button"
        aria-pressed={filterMode === "high"}
        className={`notification-center__kpi notification-center__kpi--high ${filterMode === "high" ? "is-active" : ""}`}
        onClick={() =>
          onFilterModeChange((prev) => (prev === "high" ? "all" : "high"))
        }
      >
        <span className="notification-center__kpi-top">
          <span>Quan trọng trên trang này</span>
          <StatusTag label="Quan trọng" tone="warning" />
        </span>
        <strong className="notification-center__kpi-value">
          {counts.high}
        </strong>
        <span className="notification-center__kpi-hint">
          {counts.medium} thông báo cần xử lý trên trang này
        </span>
      </button>

      <button
        type="button"
        aria-pressed={filterMode === "unread"}
        className={`notification-center__kpi notification-center__kpi--unread ${filterMode === "unread" ? "is-active" : ""}`}
        onClick={() =>
          onFilterModeChange((prev) => (prev === "unread" ? "all" : "unread"))
        }
      >
        <span className="notification-center__kpi-top">
          <span>Chưa đọc trên trang này</span>
          <ClockCircleOutlined />
        </span>
        <strong className="notification-center__kpi-value">
          {counts.unread}
        </strong>
        <span className="notification-center__kpi-hint">
          {counts.info} thông báo thông tin chung
        </span>
      </button>
    </div>
  );
}

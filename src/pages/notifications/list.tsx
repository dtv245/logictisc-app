/**
 * Trung tâm thông báo & Cảnh báo vận hành (`/notifications`).
 * Hiển thị mức độ quan trọng (Khẩn cấp, Quan trọng, Cần xử lý, Thông tin)
 * và điều hướng trực tiếp đến màn hình + lô hàng / tác vụ đang gặp vấn đề khi ấn vào.
 */

import {
  AlertOutlined,
  ArrowRightOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  InfoCircleOutlined,
  ReloadOutlined,
  SearchOutlined,
  ThunderboltOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { Alert, Button, Empty, Input, Pagination, Spin, Tag } from "antd";
import {
  useMemo,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";

import { StatusTag } from "@/components/ui/StatusTag";
import {
  DEFAULT_LIST_PAGE,
  DEFAULT_LIST_PAGE_SIZE,
  LIST_PAGE_SIZE_OPTIONS,
} from "@/constants/pagination";
import { routes } from "@/constants/routes";
import { NotificationIssuesSidebar } from "@/components/notifications/NotificationIssuesSidebar";
import { NotificationKpiBar } from "@/components/notifications/NotificationKpiBar";
import { NotificationMarkAllRead } from "@/components/layout/NotificationMarkAllRead";
import type { Notification } from "@/types/notifications/notifications.types";
import { useTmsWorkspace } from "@/hooks/tms-flow/useTmsWorkspace";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";
import {
  summarizeTriagedNotifications,
  triageNotification,
} from "@/utils/notifications/notificationTriage";
import type {
  NotificationFilterMode,
  NotificationRecord,
  NotificationSeverity,
  TriagedNotification,
} from "@/types/notifications/notificationTriage.types";
import { formatTmsDateTime } from "@/utils/tms-flow/presentation";

import "./NotificationList.scss";

const SEVERITY_ICON_MAP: Record<NotificationSeverity, ReactNode> = {
  critical: <ExclamationCircleOutlined />,
  high: <WarningOutlined />,
  medium: <ThunderboltOutlined />,
  info: <InfoCircleOutlined />,
};

const FILTER_OPTIONS: ReadonlyArray<{
  key: NotificationFilterMode;
  label: string;
}> = [
  { key: "all", label: "Tất cả" },
  { key: "unread", label: "Chưa đọc" },
  { key: "critical", label: "Khẩn cấp" },
  { key: "high", label: "Quan trọng" },
  { key: "medium", label: "Cần xử lý" },
  { key: "info", label: "Thông tin" },
];

export const NotificationList = () => {
  const navigate = useNavigate();
  const [filterMode, setFilterMode] = useState<NotificationFilterMode>("all");
  const [searchText, setSearchText] = useState("");

  const {
    current,
    setCurrent,
    pageSize,
    setPageSize,
    tableQueryResult,
  } = usePaginatedTable<NotificationRecord>({
    resource: "notifications",
    pagination: {
      current: DEFAULT_LIST_PAGE,
      pageSize: DEFAULT_LIST_PAGE_SIZE,
    },
  });

  const tms = useTmsWorkspace();
  const {
    riskShipments: tmsRiskShipments,
    unassignedShipments: tmsUnassignedShipments,
    shipments: tmsShipments,
  } = tms;

  const allShipments = useMemo(() => {
    const merged = new Map<string, (typeof tmsShipments)[number]>();
    for (const item of tmsRiskShipments ?? []) merged.set(item.id, item);
    for (const item of tmsUnassignedShipments ?? []) {
      if (!merged.has(item.id)) merged.set(item.id, item);
    }
    for (const item of tmsShipments ?? []) {
      if (!merged.has(item.id)) merged.set(item.id, item);
    }
    return [...merged.values()];
  }, [tmsRiskShipments, tmsShipments, tmsUnassignedShipments]);

  const atRiskCount =
    tms.riskCollection?.totalItems ??
    (tms.riskShipments?.length ||
      allShipments.filter((s) => s.risk !== "none").length);
  const unassignedCount =
    tms.unassignedCollection?.totalItems ??
    (tms.unassignedShipments?.length ||
      allShipments.filter((s) => !s.assignedTruckId).length);
  const aiSuggestedCount = tms.approvals?.length ?? 0;

  const rawNotifications = useMemo<readonly NotificationRecord[]>(
    () => (tableQueryResult.data?.data ?? []) as readonly NotificationRecord[],
    [tableQueryResult.data?.data],
  );
  const totalCount = tableQueryResult.data?.total ?? rawNotifications.length;
  const isInitialLoading =
    tableQueryResult.isLoading && rawNotifications.length === 0;
  const hasInitialLoadError =
    tableQueryResult.isError && rawNotifications.length === 0;

  const triagedItems = useMemo<readonly TriagedNotification[]>(() => {
    const context = {
      shipments: allShipments,
      approvals: tms.approvals ?? [],
    };
    return rawNotifications
      .map((item) => triageNotification(item, context))
      .sort((a, b) => {
        if (a.severityRank !== b.severityRank) {
          return a.severityRank - b.severityRank;
        }
        if (a.notification.isRead !== b.notification.isRead) {
          return a.notification.isRead ? 1 : -1;
        }
        return (
          new Date(b.notification.createdDate).getTime() -
          new Date(a.notification.createdDate).getTime()
        );
      });
  }, [allShipments, rawNotifications, tms.approvals]);

  const counts = useMemo(
    () => summarizeTriagedNotifications(triagedItems),
    [triagedItems],
  );

  const visibleItems = useMemo(() => {
    const normalizedQuery = searchText.trim().toLowerCase();
    return triagedItems.filter((item) => {
      if (filterMode === "unread" && item.notification.isRead) return false;
      if (
        (filterMode === "critical" ||
          filterMode === "high" ||
          filterMode === "medium" ||
          filterMode === "info") &&
        item.severity !== filterMode
      ) {
        return false;
      }

      if (!normalizedQuery) return true;

      const haystack = [
        item.notification.title,
        item.notification.message,
        item.severityLabel,
        item.categoryLabel,
        item.screenLabel,
        item.issueSummary,
        item.linkedShipment ? `#${item.linkedShipment.number}` : "",
        item.linkedShipment?.customerName ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [filterMode, searchText, triagedItems]);

  const urgentShipments = useMemo(
    () =>
      allShipments
        .filter(
          (shipment) =>
            shipment.status !== "delivered" &&
            shipment.status !== "cancelled" &&
            (shipment.risk !== "none" || !shipment.assignedTruckId),
        )
        .slice(0, 5),
    [allShipments],
  );

  const handleOpenTarget = (href: string) => {
    navigate(href);
  };

  const handleSecondaryClick = (
    event: MouseEvent<HTMLElement>,
    href: string,
  ) => {
    event.stopPropagation();
    navigate(href);
  };

  return (
    <section
      className="notification-center"
      aria-label="Trung tâm thông báo và cảnh báo vận hành"
    >
      <header className="notification-center__header">
        <div>
          <h1 className="notification-center__title">
            Trung tâm thông báo
          </h1>
        </div>

        <div className="notification-center__actions">
          <Button
            icon={<ReloadOutlined />}
            loading={tableQueryResult.isFetching}
            onClick={() => void tableQueryResult.refetch()}
          >
            Làm mới
          </Button>
          <Button
            icon={<AlertOutlined />}
            onClick={() => navigate(`${routes.tmsFlow.dispatch}?filter=at-risk`)}
          >
            Hàng đợi rủi ro ({atRiskCount})
          </Button>
          <NotificationMarkAllRead />
        </div>
      </header>

      <NotificationKpiBar counts={counts} filterMode={filterMode} onFilterModeChange={setFilterMode} totalCount={totalCount} />

      <div className="notification-center__layout">
        <div className="notification-center__panel">
          <div className="notification-center__toolbar">
            <div
              className="notification-center__filters"
              role="group"
              aria-label="Lọc theo mức độ quan trọng"
              aria-describedby="notification-center-scope-note"
            >
              {FILTER_OPTIONS.map((option) => {
                const count = counts[option.key];
                const active = filterMode === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    aria-pressed={active}
                    className={active ? "is-active" : ""}
                    onClick={() => setFilterMode(option.key)}
                  >
                    <span>{option.label}</span>
                    <span>({count})</span>
                  </button>
                );
              })}
            </div>

            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Tìm trong trang này theo tiêu đề, mã lô #1001, khách hàng..."
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              className="notification-center__search"
              aria-label="Tìm kiếm thông báo"
              aria-describedby="notification-center-scope-note"
            />
          </div>

          <p
            id="notification-center-scope-note"
            className="notification-center__scope-note"
          >
            Bộ lọc và tìm kiếm áp dụng cho trang {current}; tổng số toàn hệ
            thống: {totalCount} thông báo.
          </p>

          {tableQueryResult.isError ? (
            <Alert
              type="error"
              showIcon
              message={
                rawNotifications.length === 0
                  ? "Không thể tải danh sách thông báo"
                  : "Không thể làm mới danh sách thông báo"
              }
              description="Kiểm tra kết nối rồi thử lại."
              action={
                <Button
                  disabled={tableQueryResult.isFetching}
                  onClick={() => void tableQueryResult.refetch()}
                  size="small"
                >
                  Thử lại
                </Button>
              }
            />
          ) : null}

          {isInitialLoading ? (
            <div style={{ padding: "48px 0", textAlign: "center" }}>
              <Spin tip="Đang tải danh sách thông báo..." />
            </div>
          ) : hasInitialLoadError ? null : visibleItems.length === 0 ? (
            <Empty
              description={
                rawNotifications.length === 0
                  ? "Hiện chưa có thông báo nào"
                  : "Không có thông báo khớp bộ lọc đang chọn"
              }
            >
              {filterMode !== "all" || searchText.trim() ? (
                <Button
                  onClick={() => {
                    setFilterMode("all");
                    setSearchText("");
                  }}
                >
                  Xóa bộ lọc
                </Button>
              ) : null}
            </Empty>
          ) : (
            <div
              className="notification-center__list"
              role="list"
              aria-label="Danh sách thông báo"
            >
              {visibleItems.map((item) => {
                const { notification, linkedShipment } = item;
                return (
                  <article
                    key={notification.id}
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
              })}
            </div>
          )}

          {!isInitialLoading && !hasInitialLoadError ? (
            <div className="notification-center__pagination">
              <span className="notification-center__subtitle">
                Hiển thị {visibleItems.length} / {rawNotifications.length}{" "}
                thông báo trên trang {current}
              </span>
              <Pagination
                current={current}
                pageSize={pageSize}
                total={totalCount}
                showSizeChanger
                pageSizeOptions={[...LIST_PAGE_SIZE_OPTIONS]}
                onChange={(nextPage, nextPageSize) => {
                  if (nextPageSize && nextPageSize !== pageSize) {
                    setPageSize(nextPageSize);
                  }
                  setCurrent(nextPage);
                }}
              />
            </div>
          ) : null}
        </div>

        <NotificationIssuesSidebar
          aiSuggestedCount={aiSuggestedCount}
          atRiskCount={atRiskCount}
          unassignedCount={unassignedCount}
          urgentShipments={urgentShipments}
        />
      </div>
    </section>
  );
};

export type { Notification };

import { useCallback, useState } from "react";
import { Alert, Button, Select, Space, Spin, Table, Tabs, Tag, message } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import { EmptyState } from "@/components/EmptyState";
import { ForbiddenState, QueryErrorState } from "@/components/ErrorStates";
import { PageHeader } from "@/components/PageHeader";
import { StatusTag } from "@/components/StatusTag";
import { AttendanceAdjustmentModal } from "@/components/drivers/attendance/AttendanceAdjustmentModal";
import { AttendanceRangePicker } from "@/components/drivers/attendance/AttendanceRangePicker";
import styles from "@/components/drivers/attendance/attendance.module.css";
import { routes } from "@/constants/routes";
import { DEFAULT_LIST_PAGE_SIZE } from "@/constants/pagination";
import { formatDateOnly, formatDateTime } from "@/utils/formatters/dateTime";
import { useAttendanceAdjustments, useDriverAttendanceOverview } from "@/hooks/drivers/useDriverAttendance";
import { useDriverProfileRequest } from "@/hooks/drivers/useDriverProfileRequest";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import type {
  AttendanceAdjustmentStatus,
  AttendanceAdjustmentView,
  AttendanceRangePreset,
  AttendanceShiftStatus,
  DriverAttendanceOverviewRowView,
} from "@/types/drivers/driver-attendance.types";
import {
  ATTENDANCE_TIME_ZONE,
  adjustmentStatusTone,
  formatDateTimeInZone,
  resolvePresetRange,
  shiftStatusTone,
} from "@/utils/drivers/attendance";
import { normalizeHttpError } from "@/utils/httpError";
import { formatDurationMinutes } from "@/utils/duration";

const STATUS_OPTIONS: readonly AttendanceShiftStatus[] = ["OPEN", "ON_BREAK", "COMPLETED", "VOIDED"];
const ADJUSTMENT_STATUS_OPTIONS: readonly AttendanceAdjustmentStatus[] = ["PENDING", "APPROVED", "REJECTED"];
const ALLOWED_ROLES = ["ADMIN", "DISPATCHER", "PAYROLL", "PAYROLL_MANAGER"] as const;
const MANAGE_ROLES = ["ADMIN", "DISPATCHER"] as const;

const hasRole = (roles: readonly string[] | undefined, accepted: readonly string[]): boolean =>
  Boolean(roles?.some((role) => accepted.includes(role)));

const driverProfileUrl = (driverId: string): string =>
  `${routes.resources.drivers.show.replace(":id", encodeURIComponent(driverId))}?tab=attendance`;

export function DriverAttendancePage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const currentUser = useCurrentUser();
  const timezone = ATTENDANCE_TIME_ZONE;
  const [messageApi, messageContext] = message.useMessage();
  const roles = currentUser.data?.roles;
  const canManage = hasRole(roles, MANAGE_ROLES);
  const [activeTab, setActiveTab] = useState("overview");
  const [range, setRange] = useState<{ preset: AttendanceRangePreset; from: string; to: string }>(() => ({
    preset: "last7Days",
    ...resolvePresetRange("last7Days", timezone),
  }));
  const [driverId, setDriverId] = useState<string | undefined>();
  const [shiftStatus, setShiftStatus] = useState<AttendanceShiftStatus | undefined>();
  const [overviewPage, setOverviewPage] = useState(1);
  const [adjustmentStatus, setAdjustmentStatus] = useState<AttendanceAdjustmentStatus | undefined>("PENDING");
  const [adjustmentPage, setAdjustmentPage] = useState(1);
  const [reviewTarget, setReviewTarget] = useState<AttendanceAdjustmentView | null>(null);

  const loadDrivers = useCallback(
    (signal: AbortSignal) => driverProfileApi.listDrivers({ page: 1, pageSize: 100 }, signal),
    [],
  );
  const drivers = useDriverProfileRequest(loadDrivers);

  const overview = useDriverAttendanceOverview({
    from: range.from,
    to: range.to,
    driverId,
    status: shiftStatus,
    page: overviewPage,
    pageSize: DEFAULT_LIST_PAGE_SIZE,
    timezone,
  });

  const adjustments = useAttendanceAdjustments({
    status: adjustmentStatus,
    driverId,
    page: adjustmentPage,
    pageSize: DEFAULT_LIST_PAGE_SIZE,
  });

  if (currentUser.isLoading) return <Spin aria-label={t("asyncState.loading")} />;
  if (!hasRole(roles, ALLOWED_ROLES)) return <ForbiddenState />;

  const driverOptions = (drivers.data?.items ?? []).map((driver) => ({
    value: driver.id,
    label: `${driver.firstName} ${driver.lastName}`.trim() || driver.id,
  }));

  const overviewColumns: ColumnsType<DriverAttendanceOverviewRowView> = [
    {
      title: t("driverAttendance.overview.columnsDriver"),
      dataIndex: "driverName",
      key: "driverName",
      render: (_value, row) => (
        <Button
          className="table-number-link"
          type="link"
          style={{ paddingInline: 0 }}
          onClick={() => navigate(driverProfileUrl(row.driverId))}
        >
          {row.driverName || row.driverId}
        </Button>
      ),
    },
    { title: t("driverAttendance.overview.columnsShifts"), dataIndex: "totalShifts", key: "totalShifts", align: "right" },
    { title: t("driverAttendance.overview.columnsCompleted"), dataIndex: "completedShifts", key: "completedShifts", align: "right" },
    {
      title: t("driverAttendance.overview.columnsNetWork"),
      dataIndex: "totalNetWorkMinutes",
      key: "totalNetWorkMinutes",
      align: "right",
      render: (value: number) => formatDurationMinutes(value, i18n.language),
    },
    {
      title: t("driverAttendance.overview.columnsBreakTime"),
      dataIndex: "totalBreakMinutes",
      key: "totalBreakMinutes",
      align: "right",
      render: (value: number) => formatDurationMinutes(value, i18n.language),
    },
    {
      title: t("driverAttendance.overview.columnsOvertime"),
      dataIndex: "totalOvertimeMinutes",
      key: "totalOvertimeMinutes",
      align: "right",
      render: (value: number) => (
        <span style={value > 0 ? { color: "#7c3aed", fontWeight: 600 } : undefined}>
          {formatDurationMinutes(value, i18n.language)}
        </span>
      ),
    },
    {
      title: t("driverAttendance.overview.columnsActiveShift"),
      key: "activeShift",
      render: (_value, row) => row.activeShiftStatus ? (
        <Space direction="vertical" size={2}>
          <StatusTag
            label={t(`driverAttendance.status.${row.activeShiftStatus}`)}
            tone={shiftStatusTone(row.activeShiftStatus)}
          />
          {row.activeShiftCheckInAt ? (
            <span className={styles.muted}>
              {formatDateTimeInZone(row.activeShiftCheckInAt, timezone, i18n.language)}
            </span>
          ) : null}
        </Space>
      ) : "—",
    },
    {
      title: t("driverAttendance.overview.columnsPending"),
      dataIndex: "pendingAdjustments",
      key: "pendingAdjustments",
      align: "right",
      render: (value: number) => value > 0
        ? <Tag color="orange">{t("driverAttendance.overview.pendingBadge", { count: value })}</Tag>
        : value,
    },
    {
      title: t("driverAttendance.overview.columnsActions"),
      key: "actions",
      render: (_value, row) => (
        <Button size="small" onClick={() => navigate(driverProfileUrl(row.driverId))}>
          {t("driverAttendance.overview.openDriver")}
        </Button>
      ),
    },
  ];

  const adjustmentColumns: ColumnsType<AttendanceAdjustmentView> = [
    {
      title: t("driverAttendance.overview.columnsDriver"),
      dataIndex: "driverName",
      key: "driverName",
      render: (_value, row) => row.driverName || row.driverId,
    },
    {
      title: t("driverAttendance.overview.columnsPeriod"),
      dataIndex: "shiftWorkDate",
      key: "shiftWorkDate",
      render: (value: string | null) => value ? formatDateOnly(value, { locale: i18n.language }) : "—",
    },
    {
      title: t("driverAttendance.overview.columnsRequestType"),
      dataIndex: "requestType",
      key: "requestType",
      render: (value: AttendanceAdjustmentView["requestType"]) => (
        <Tag>{t(`driverAttendance.adjustmentType.${value}`)}</Tag>
      ),
    },
    {
      title: t("driverAttendance.review.compareTitle"),
      key: "compare",
      render: (_value, row) => (
        <div style={{ fontSize: 12 }}>
          <div>
            {row.previousCheckInAt
              ? `${formatDateTime(row.previousCheckInAt, { locale: i18n.language, timeZone: timezone })} – ${row.previousCheckOutAt ? formatDateTime(row.previousCheckOutAt, { locale: i18n.language, timeZone: timezone }) : "—"}`
              : "—"}
          </div>
          <div>
            {row.requestType === "VOID_SHIFT"
              ? t("driverAttendance.adjustmentType.VOID_SHIFT")
              : row.requestedCheckInAt
                ? `${formatDateTime(row.requestedCheckInAt, { locale: i18n.language, timeZone: timezone })} – ${row.requestedCheckOutAt ? formatDateTime(row.requestedCheckOutAt, { locale: i18n.language, timeZone: timezone }) : "—"}`
                : "—"}
          </div>
        </div>
      ),
    },
    {
      title: t("driverAttendance.overview.columnsReason"),
      dataIndex: "reason",
      key: "reason",
      ellipsis: true,
    },
    {
      title: t("driverAttendance.overview.columnsStatus"),
      dataIndex: "status",
      key: "status",
      render: (value: AttendanceAdjustmentStatus) => (
        <StatusTag
          label={t(`driverAttendance.adjustmentStatus.${value}`)}
          tone={adjustmentStatusTone(value)}
        />
      ),
    },
    {
      title: t("driverAttendance.overview.columnsRequestedAt"),
      dataIndex: "requestedAt",
      key: "requestedAt",
      render: (value: string) => formatDateTimeInZone(value, timezone, i18n.language),
    },
    ...(canManage
      ? [{
          title: t("driverAttendance.overview.columnsActions"),
          key: "actions",
          render: (_value: unknown, row: AttendanceAdjustmentView) => (
            <Button
              size="small"
              disabled={row.status !== "PENDING"}
              onClick={() => setReviewTarget(row)}
            >
              {t("driverAttendance.overview.process")}
            </Button>
          ),
        }]
      : []),
  ];

  const overviewError = overview.error;
  const adjustmentsError = adjustments.error;

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      {messageContext}
      <PageHeader
        description={t("driverAttendance.overview.subtitle")}
        title={t("driverAttendance.overview.title")}
        extra={
          <Button
            icon={<ReloadOutlined />}
            loading={activeTab === "overview" ? overview.loading : adjustments.loading}
            onClick={() => {
              if (activeTab === "overview") {
                overview.reload();
                drivers.reload();
              } else {
                adjustments.reload();
              }
            }}
          >
            {t("driverAttendance.refresh")}
          </Button>
        }
      />

      <div className={styles.filterBar}>
        <AttendanceRangePicker
          from={range.from}
          preset={range.preset}
          timeZone={timezone}
          to={range.to}
          onChange={(next) => {
            setRange(next);
            setOverviewPage(1);
            setAdjustmentPage(1);
          }}
        />
        <Select
          allowClear
          loading={drivers.loading}
          options={driverOptions}
          placeholder={t("driverAttendance.overview.filterDriverPlaceholder")}
          showSearch
          optionFilterProp="label"
          aria-label={t("driverAttendance.overview.filterDriver")}
          style={{ minWidth: 240 }}
          value={driverId}
          onChange={(value?: string) => {
            setDriverId(value);
            setOverviewPage(1);
            setAdjustmentPage(1);
          }}
        />
      </div>

      <Tabs
        activeKey={activeTab}
        items={[
          {
            key: "overview",
            label: t("driverAttendance.overview.tabOverview"),
            children: (
              <Space direction="vertical" size="middle" style={{ width: "100%" }}>
                <div className={styles.filterBar}>
                  <Select
                    allowClear
                    options={STATUS_OPTIONS.map((value) => ({
                      value,
                      label: t(`driverAttendance.status.${value}`),
                    }))}
                    placeholder={t("driverAttendance.overview.filterStatus")}
                    aria-label={t("driverAttendance.overview.filterStatus")}
                    style={{ minWidth: 220 }}
                    value={shiftStatus}
                    onChange={(value?: AttendanceShiftStatus) => {
                      setShiftStatus(value);
                      setOverviewPage(1);
                    }}
                  />
                </div>
                {overviewError ? (
                  <QueryErrorState
                    description={normalizeHttpError(overviewError).message}
                    onRetry={overview.reload}
                    retrying={overview.loading}
                  />
                ) : (
                  <Table<DriverAttendanceOverviewRowView>
                    columns={overviewColumns}
                    dataSource={overview.data?.items ?? []}
                    loading={overview.loading}
                    locale={{ emptyText: <EmptyState description={t("driverAttendance.overview.noRows")} /> }}
                    pagination={{
                      current: overview.data?.currentPage ?? overviewPage,
                      pageSize: overview.data?.pageSize ?? DEFAULT_LIST_PAGE_SIZE,
                      total: overview.data?.totalItems ?? 0,
                      showSizeChanger: false,
                      onChange: (nextPage) => setOverviewPage(nextPage),
                    }}
                    rowKey="driverId"
                    scroll={{ x: "max-content" }}
                  />
                )}
              </Space>
            ),
          },
          {
            key: "adjustments",
            label: t("driverAttendance.overview.tabAdjustments"),
            children: (
              <Space direction="vertical" size="middle" style={{ width: "100%" }}>
                <div className={styles.filterBar}>
                  <Select
                    allowClear
                    options={ADJUSTMENT_STATUS_OPTIONS.map((value) => ({
                      value,
                      label: t(`driverAttendance.adjustmentStatus.${value}`),
                    }))}
                    placeholder={t("driverAttendance.overview.columnsStatus")}
                    aria-label={t("driverAttendance.overview.columnsStatus")}
                    style={{ minWidth: 220 }}
                    value={adjustmentStatus}
                    onChange={(value?: AttendanceAdjustmentStatus) => {
                      setAdjustmentStatus(value);
                      setAdjustmentPage(1);
                    }}
                  />
                </div>
                {adjustmentsError ? (
                  <QueryErrorState
                    description={normalizeHttpError(adjustmentsError).message}
                    onRetry={adjustments.reload}
                    retrying={adjustments.loading}
                  />
                ) : (
                  <Table<AttendanceAdjustmentView>
                    columns={adjustmentColumns}
                    dataSource={adjustments.data?.items ?? []}
                    loading={adjustments.loading}
                    locale={{ emptyText: <EmptyState description={t("driverAttendance.overview.noAdjustments")} /> }}
                    pagination={{
                      current: adjustments.data?.currentPage ?? adjustmentPage,
                      pageSize: adjustments.data?.pageSize ?? DEFAULT_LIST_PAGE_SIZE,
                      total: adjustments.data?.totalItems ?? 0,
                      showSizeChanger: false,
                      onChange: (nextPage) => setAdjustmentPage(nextPage),
                    }}
                    rowKey="id"
                    scroll={{ x: "max-content" }}
                  />
                )}
              </Space>
            ),
          },
        ]}
        onChange={(key) => {
          setActiveTab(key);
          if (key === "overview") overview.reload();
          else adjustments.reload();
        }}
      />

      {adjustments.mutationError ? (
        <Alert
          showIcon
          type="error"
          message={t("driverAttendance.errors.mutationFailed")}
          description={normalizeHttpError(adjustments.mutationError).message}
        />
      ) : null}

      <AttendanceAdjustmentModal
        adjustment={reviewTarget}
        loading={adjustments.mutating}
        mode="review"
        open={Boolean(reviewTarget)}
        timezone={timezone}
        onApprove={async (body) => {
          if (!reviewTarget) return;
          await adjustments.approveAdjustment(reviewTarget.id, body);
          messageApi.success(t("driverAttendance.review.approved"));
          setReviewTarget(null);
          overview.reload();
        }}
        onCancel={() => setReviewTarget(null)}
        onReject={async (body) => {
          if (!reviewTarget) return;
          await adjustments.rejectAdjustment(reviewTarget.id, body);
          messageApi.success(t("driverAttendance.review.rejected"));
          setReviewTarget(null);
          overview.reload();
        }}
      />
    </Space>
  );
}

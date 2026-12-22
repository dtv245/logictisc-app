import { useCallback, useState } from "react";
import { Button, Select, Space, Spin, Table } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import { EmptyState } from "@/components/ui/EmptyState";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusTag } from "@/components/ui/StatusTag";
import { AttendanceRangePicker } from "@/components/drivers/attendance/AttendanceRangePicker";
import styles from "@/components/drivers/attendance/attendance.module.css";
import { routes } from "@/constants/routes";
import { DEFAULT_LIST_PAGE_SIZE } from "@/constants/pagination";
import { useDriverAttendanceOverview } from "@/hooks/drivers/useDriverAttendance";
import { useDriverProfileRequest } from "@/hooks/drivers/useDriverProfileRequest";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import type {
  AttendanceRangePreset,
  AttendanceShiftStatus,
  DriverAttendanceOverviewRowView,
} from "@/types/drivers/driver-attendance.types";
import {
  ATTENDANCE_TIME_ZONE,
  formatDateTimeInZone,
  resolvePresetRange,
  shiftStatusTone,
} from "@/utils/drivers/attendance";
import { normalizeHttpError } from "@/lib/httpError";
import { formatDurationMinutes } from "@/utils/duration";

const STATUS_OPTIONS: readonly AttendanceShiftStatus[] = ["OPEN", "ON_BREAK", "COMPLETED", "VOIDED"];
const ALLOWED_ROLES = ["ADMIN", "DISPATCHER", "PAYROLL", "PAYROLL_MANAGER"] as const;

const hasRole = (roles: readonly string[] | undefined, accepted: readonly string[]): boolean =>
  Boolean(roles?.some((role) => accepted.includes(role)));

const driverProfileUrl = (driverId: string): string =>
  `${routes.resources.drivers.show.replace(":id", encodeURIComponent(driverId))}?tab=attendance`;

export function DriverAttendancePage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const currentUser = useCurrentUser();
  const timezone = ATTENDANCE_TIME_ZONE;
  const roles = currentUser.data?.roles;
  const [range, setRange] = useState<{ preset: AttendanceRangePreset; from: string; to: string }>(() => ({
    preset: "last7Days",
    ...resolvePresetRange("last7Days", timezone),
  }));
  const [driverId, setDriverId] = useState<string | undefined>();
  const [shiftStatus, setShiftStatus] = useState<AttendanceShiftStatus | undefined>();
  const [overviewPage, setOverviewPage] = useState(1);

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
      title: t("driverAttendance.overview.columnsActions"),
      key: "actions",
      render: (_value, row) => (
        <Button size="small" onClick={() => navigate(driverProfileUrl(row.driverId))}>
          {t("driverAttendance.overview.openDriver")}
        </Button>
      ),
    },
  ];

  return (
    <Space direction="vertical" size="large" style={{ width: "100%" }}>
      <PageHeader
        description={t("driverAttendance.overview.subtitle")}
        title={t("driverAttendance.overview.title")}
        extra={
          <Button
            icon={<ReloadOutlined />}
            loading={overview.loading}
            onClick={() => {
              overview.reload();
              drivers.reload();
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
          }}
        />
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

      {overview.error ? (
        <QueryErrorState
          description={normalizeHttpError(overview.error).message}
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
  );
}

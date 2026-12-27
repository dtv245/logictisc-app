/** Bảng công cả đội: theo tuần là từng ngày của mỗi tài xế, theo tháng là số tổng. */
import { useCan } from "@refinedev/core";
import { Button, Skeleton, Table, type TableColumnsType, type TablePaginationConfig } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import type { ShiftAction } from "@/components/drivers/attendance/ShiftActionDialog";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { recordPath, routes } from "@/constants/routes";
import { useShiftText } from "@/hooks/drivers/useShiftText";
import type { TeamAttendanceRow } from "@/hooks/drivers/useTeamAttendance";
import type { AttendanceShiftView } from "@/types/drivers/driver-attendance.types";
import { ATTENDANCE_TIME_ZONE, formatDateInZone } from "@/utils/drivers/attendance";
import { periodDays, type AttendancePeriod } from "@/utils/drivers/attendancePeriod";
import { SHIFT_TONES, shiftState } from "@/utils/drivers/shiftState";

type OpenShift = (action: ShiftAction) => void;

/** Nhân viên lương không mở được hồ sơ vận hành, chỉ mở được phần lương của tài xế. */
const DriverName = ({ row }: { row: TeamAttendanceRow }) => {
  const canOpenProfile = useCan({ action: "show", resource: "drivers" }).data?.can === true;
  const canOpenPayroll = useCan({ action: "DRIVER_PAYROLL_PROFILE_VIEW", resource: "drivers" }).data?.can === true;
  const name = row.driverName || row.driverId;
  if (canOpenProfile) {
    return <Link to={`${recordPath(routes.resources.drivers.show, row.driverId)}?tab=attendance`}>{name}</Link>;
  }
  if (canOpenPayroll) {
    return <Link to={driverProfileRoutes.payrollProfile.replace(":driverId", encodeURIComponent(row.driverId))}>{name}</Link>;
  }
  return <>{name}</>;
};

interface DayCellProps {
  date: string;
  onOpen: OpenShift;
  row: TeamAttendanceRow;
}

const ShiftHours = ({ shift }: { shift: AttendanceShiftView }) => {
  const { t } = useTranslation();
  const { duration, time } = useShiftText();
  const state = shiftState(shift, new Date());
  if (state === "finished" || state === "full") return <>{duration(shift.netWorkMinutes)}</>;
  const label = state === "missingOut"
    ? t("driverAttendance.state.missingOut")
    : t("driverAttendance.team.checkedIn", { time: time(shift.checkInAt) });
  return <StatusTag label={label} tone={SHIFT_TONES[state]} />;
};

const DayCell = ({ date, onOpen, row }: DayCellProps) => {
  const { t } = useTranslation();
  const { day } = useShiftText();
  const note = (key: string) => <span className="table-cell-empty">{t(`driverAttendance.team.${key}`)}</span>;

  const today = formatDateInZone(new Date(), ATTENDANCE_TIME_ZONE);
  if (date > today) return note("notYet");
  if (row.isError) return note("unknown");
  if (!row.shifts) return <Skeleton.Input active size="small" />;
  const shifts = row.shifts.filter(({ status, workDate }) => workDate === date && status !== "VOIDED");
  if (shifts.length === 0) return note(date === today ? "notIn" : "noShift");

  return shifts.map((shift) => (
    <Button
      className="table-cell-button"
      key={shift.id}
      onClick={() => onOpen({ driverId: row.driverId, driverName: row.driverName ?? undefined, kind: "view", shift })}
      title={t("driverAttendance.details.title", { day: day(date) })}
      type="text"
    >
      <ShiftHours shift={shift} />
    </Button>
  ));
};

const WorkTotal = ({ row }: { row: TeamAttendanceRow }) => {
  const { t } = useTranslation();
  const { duration } = useShiftText();
  return (
    <TwoLineCell
      main={duration(row.totalNetWorkMinutes)}
      sub={row.totalOvertimeMinutes > 0
        ? t("driverAttendance.team.overtime", { value: duration(row.totalOvertimeMinutes) })
        : undefined}
    />
  );
};

interface TeamAttendanceTableProps {
  loading: boolean;
  onOpen: OpenShift;
  pagination: TablePaginationConfig;
  period: AttendancePeriod;
  rows: TeamAttendanceRow[];
}

export const TeamAttendanceTable = ({ loading, onOpen, pagination, period, rows }: TeamAttendanceTableProps) => {
  const { t } = useTranslation();
  const { duration, weekday } = useShiftText();
  const title = (key: string) => t(`driverAttendance.team.columns.${key}`);
  const isWeek = period.unit === "week";

  const driver: TableColumnsType<TeamAttendanceRow>[number] = {
    fixed: "left",
    key: "driver",
    render: (_, row) => <DriverName row={row} />,
    title: title("driver"),
    width: 168,
  };
  const weekColumns: TableColumnsType<TeamAttendanceRow> = [
    driver,
    ...periodDays(period).map((date) => ({
      key: date,
      render: (_: unknown, row: TeamAttendanceRow) => <DayCell date={date} onOpen={onOpen} row={row} />,
      title: weekday(date),
      width: 120,
    })),
    { align: "right", key: "total", render: (_, row) => <WorkTotal row={row} />, title: title("weekTotal"), width: 160 },
  ];
  const monthColumns: TableColumnsType<TeamAttendanceRow> = [
    driver,
    { align: "right", dataIndex: "totalShifts", key: "shifts", title: title("shifts") },
    { align: "right", key: "work", render: (_, row) => duration(row.totalNetWorkMinutes), title: title("work") },
    { align: "right", key: "break", render: (_, row) => duration(row.totalBreakMinutes), title: title("break") },
    { align: "right", key: "overtime", render: (_, row) => duration(row.totalOvertimeMinutes), title: title("overtime") },
    { align: "right", dataIndex: "activeShifts", key: "open", title: title("open") },
  ];

  return (
    <Table<TeamAttendanceRow>
      bordered={isWeek}
      columns={isWeek ? weekColumns : monthColumns}
      dataSource={rows}
      loading={loading}
      locale={{ emptyText: loading ? " " : t("driverAttendance.team.empty") }}
      pagination={pagination}
      rowKey="driverId"
      scroll={{ x: isWeek ? 1120 : 720 }}
      size="middle"
    />
  );
};

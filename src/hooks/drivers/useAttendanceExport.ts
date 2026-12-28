/** Tải công của cả đội trong khoảng ngày đang xem ra tệp Excel: tổng theo tài xế và từng ca. */
import { useNotification } from "@refinedev/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { useShiftText } from "@/hooks/drivers/useShiftText";
import type { AttendanceShiftView, DriverAttendanceOverviewRowView } from "@/types/drivers/driver-attendance.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { ATTENDANCE_TIME_ZONE, type AttendanceDateRange } from "@/utils/drivers/attendance";
import { downloadXlsx } from "@/utils/export/xlsx";

const PAGE_SIZE = 100;
/** Hỏi backend từng đợt nhỏ, vì mỗi tài xế là một lần gọi. */
const BATCH_SIZE = 5;

const listDrivers = async (range: AttendanceDateRange): Promise<DriverAttendanceOverviewRowView[]> => {
  const rows: DriverAttendanceOverviewRowView[] = [];
  for (let page = 1; ; page += 1) {
    const result = await driverAttendanceApi.getOverview({ ...range, page, pageSize: PAGE_SIZE, timezone: ATTENDANCE_TIME_ZONE });
    rows.push(...result.items);
    if (result.items.length === 0 || rows.length >= result.totalItems) return rows;
  }
};

const listShifts = async (drivers: readonly DriverAttendanceOverviewRowView[], range: AttendanceDateRange) => {
  const rows: { driverName: string; shift: AttendanceShiftView }[] = [];
  const working = drivers.filter(({ totalShifts }) => totalShifts > 0);
  for (let start = 0; start < working.length; start += BATCH_SIZE) {
    const timelines = await Promise.all(
      working.slice(start, start + BATCH_SIZE).map(({ driverId }) =>
        driverAttendanceApi.getDriverTimeline(driverId, { ...range, timezone: ATTENDANCE_TIME_ZONE })),
    );
    timelines.forEach(({ shifts }, index) => {
      const driverName = working[start + index].driverName ?? "";
      rows.push(...shifts.map((shift) => ({ driverName, shift })));
    });
  }
  return rows;
};

const hours = (minutes: number): number => Math.round((minutes / 60) * 100) / 100;

export const useAttendanceExport = () => {
  const { t } = useTranslation();
  const { open } = useNotification();
  const { status, time } = useShiftText();
  const [isExporting, setIsExporting] = useState(false);
  const title = (key: string) => t(`driverAttendance.team.export.${key}`);
  const column = (key: string) => t(`driverAttendance.columns.${key}`);

  const exportRange = async ({ from, to }: AttendanceDateRange) => {
    setIsExporting(true);
    try {
      const drivers = await listDrivers({ from, to });
      const shifts = await listShifts(drivers, { from, to });
      downloadXlsx(`cham-cong_${from}_${to}.xlsx`, [
        {
          name: title("totals"),
          rows: [
            [title("driver"), title("shifts"), title("workHours"), title("breakHours"), title("overtimeHours"), title("openShifts")],
            ...drivers.map((driver) => [
              driver.driverName, driver.totalShifts, hours(driver.totalNetWorkMinutes), hours(driver.totalBreakMinutes),
              hours(driver.totalOvertimeMinutes), driver.activeShifts,
            ]),
          ],
        },
        {
          name: title("shifts"),
          rows: [
            [title("driver"), column("day"), column("checkIn"), column("checkOut"), title("breakHours"), title("workHours"), title("overtimeHours"), column("status")],
            ...shifts.map(({ driverName, shift }) => [
              driverName, shift.workDate, time(shift.checkInAt), shift.checkOutAt ? time(shift.checkOutAt) : "", hours(shift.breakMinutes),
              shift.checkOutAt ? hours(shift.netWorkMinutes) : null, hours(shift.overtimeMinutes), status(shift).label,
            ]),
          ],
        },
      ]);
    } catch (error) {
      open?.({ message: apiErrorText(error, t, title("failed")), type: "error" });
    } finally {
      setIsExporting(false);
    }
  };

  return { exportRange, isExporting };
};

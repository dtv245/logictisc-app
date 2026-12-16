import { DatePicker, Segmented, Space } from "antd";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";

import type { AttendanceRangePreset } from "@/types/drivers/driver-attendance.types";
import {
  ATTENDANCE_TIME_ZONE,
  formatDateInZone,
  resolvePresetRange,
} from "@/utils/drivers/attendance";

const { RangePicker } = DatePicker;

export interface AttendanceRangeChange {
  preset: AttendanceRangePreset;
  from: string;
  to: string;
}

export interface AttendanceRangePickerProps {
  preset: AttendanceRangePreset;
  from: string;
  to: string;
  timeZone?: string;
  onChange: (next: AttendanceRangeChange) => void;
}

export function AttendanceRangePicker({
  preset,
  from,
  to,
  timeZone = ATTENDANCE_TIME_ZONE,
  onChange,
}: AttendanceRangePickerProps) {
  const { t } = useTranslation();
  const options: { label: string; value: AttendanceRangePreset }[] = [
    { label: t("driverAttendance.range.today"), value: "today" },
    { label: t("driverAttendance.range.last7Days"), value: "last7Days" },
    { label: t("driverAttendance.range.thisWeek"), value: "thisWeek" },
    { label: t("driverAttendance.range.thisMonth"), value: "thisMonth" },
    { label: t("driverAttendance.range.custom"), value: "custom" },
  ];

  const handlePreset = (value: string | number) => {
    const nextPreset = value as AttendanceRangePreset;
    if (nextPreset === "custom") {
      onChange({ preset: "custom", from, to });
      return;
    }
    const range = resolvePresetRange(nextPreset, timeZone);
    onChange({ preset: nextPreset, from: range.from, to: range.to });
  };

  return (
    <Space wrap size={8}>
      <Segmented
        aria-label={t("driverAttendance.range.label")}
        options={options}
        value={preset}
        onChange={handlePreset}
      />
      {preset === "custom" ? (
        <RangePicker
          allowClear={false}
          aria-label={t("driverAttendance.range.label")}
          format="DD/MM/YYYY"
          value={[dayjs(from), dayjs(to)]}
          onChange={(values) => {
            const start = values?.[0];
            const end = values?.[1];
            if (!start || !end) return;
            onChange({
              preset: "custom",
              from: start.format("YYYY-MM-DD"),
              to: end.format("YYYY-MM-DD"),
            });
          }}
        />
      ) : null}
      <span className="sr-only" aria-live="polite">
        {formatDateInZone(new Date(), timeZone)}
      </span>
    </Space>
  );
}

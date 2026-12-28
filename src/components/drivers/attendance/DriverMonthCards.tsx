/** Tổng giờ làm của tháng và các mốc trong ca hôm nay của một tài xế. */
import { Card, Descriptions, Timeline, Typography, theme } from "antd";
import { useTranslation } from "react-i18next";

import { RecordArea } from "@/components/drivers/profile/RecordArea";
import { MONTHLY_OVERTIME_MINUTES } from "@/constants/workHours";
import { useDriverFormat } from "@/hooks/drivers/useDriverFormat";
import type { DriverHours } from "@/hooks/drivers/useDriverHours";
import { useShiftText } from "@/hooks/drivers/useShiftText";
import { resolvePresetRange } from "@/utils/drivers/attendance";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { statusColors } from "@/utils/status/statusPalette";

interface DriverMonthCardProps {
  hours: DriverHours;
  /** Số ngày phép năm còn lại; chưa ai nhập thì để trống. */
  leaveDays?: number | string | null;
}

export const DriverMonthCard = ({ hours, leaveDays }: DriverMonthCardProps) => {
  const { i18n, t } = useTranslation();
  const { duration } = useDriverFormat();
  const month = hours.data?.month;
  const text = (key: string, values?: Record<string, number | string>) => t(`driverAttendance.month.${key}`, values);
  const edits = month?.shifts.flatMap(({ adjustments }) => adjustments.filter(({ requestType }) => requestType === "EDIT_TIME")) ?? [];
  const name = new Date(`${month?.fromDate ?? resolvePresetRange("thisMonth").from}T00:00:00`)
    .toLocaleDateString(toIntlLocale(i18n.language), { month: "long" });

  const items = month
    ? [
        { key: "shifts", children: text("shiftCount", { count: month.summary.totalShifts }) },
        { key: "regular", children: duration(month.summary.totalRegularMinutes) },
        {
          key: "overtime",
          children: text("overtimeValue", {
            limit: duration(MONTHLY_OVERTIME_MINUTES),
            value: duration(month.summary.totalOvertimeMinutes),
          }),
        },
        { key: "leave", children: leaveDays == null ? "—" : t("driverProfile.hours.days", { count: Number(leaveDays) }) },
        { key: "edits", children: edits.length > 0 ? text("editCount", { count: edits.length }) : text("noEdit") },
      ]
    : [];
  return (
    <Card title={name.charAt(0).toLocaleUpperCase() + name.slice(1)}>
      <RecordArea queries={[hours]}>
        <Descriptions
          className="resource-detail-view"
          column={1}
          items={items.map((item) => ({ ...item, label: text(item.key) }))}
          size="small"
        />
      </RecordArea>
    </Card>
  );
};

export const DriverTodayCard = ({ hours }: Pick<DriverMonthCardProps, "hours">) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const { breakTime, duration, time } = useShiftText();
  const shift = hours.todayShift;
  const color = (tone: "neutral" | "processing" | "success") => statusColors(tone, token).text;

  const steps = shift
    ? [
        { at: shift.checkInAt, main: t("driverAttendance.today.in", { time: time(shift.checkInAt) }), sub: shift.checkInLocation, tone: "success" as const },
        ...shift.breaks.map((item) => ({
          at: item.startedAt,
          main: breakTime(item),
          sub: item.durationMinutes == null ? null : duration(item.durationMinutes),
          tone: item.endedAt ? "neutral" as const : "processing" as const,
        })),
        ...(shift.checkOutAt
          ? [{ at: shift.checkOutAt, main: t("driverAttendance.today.out", { time: time(shift.checkOutAt) }), sub: shift.checkOutLocation, tone: "success" as const }]
          : []),
      ]
    : [];
  return (
    <Card title={t("driverAttendance.today.title")}>
      <RecordArea queries={[hours]}>
        {steps.length > 0 ? (
          <Timeline
            items={steps.map(({ at, main, sub, tone }) => ({
              key: at,
              color: color(tone),
              children: (
                <>
                  <div>{main}</div>
                  {sub ? <Typography.Text style={{ fontSize: 12 }} type="secondary">{sub}</Typography.Text> : null}
                </>
              ),
            }))}
          />
        ) : <Typography.Text type="secondary">{t("drivers.today.absent")}</Typography.Text>}
      </RecordArea>
    </Card>
  );
};

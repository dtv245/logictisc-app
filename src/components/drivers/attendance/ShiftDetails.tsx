/** Ngăn chi tiết một ca: các lần nghỉ, xe, ghi chú và lịch sử sửa công. */
import { Button, Descriptions, Drawer, Flex, type DescriptionsProps } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { StatusTag } from "@/components/ui/StatusTag";
import { recordPath, routes } from "@/constants/routes";
import { useShiftText } from "@/hooks/drivers/useShiftText";
import type { AttendanceShiftView } from "@/types/drivers/driver-attendance.types";
import { ATTENDANCE_TIME_ZONE, formatDateTimeInZone } from "@/utils/drivers/attendance";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

const ShiftFacts = ({ shift }: { shift: AttendanceShiftView }) => {
  const { i18n, t } = useTranslation();
  const { breakTime, duration, time } = useShiftText();
  const locale = toIntlLocale(i18n.language);
  const notes = [shift.checkInNote, shift.checkOutNote].map((note) => note?.trim()).filter(Boolean);

  const items: DescriptionsProps["items"] = [
    { key: "checkIn", children: [time(shift.checkInAt), shift.checkInLocation].filter(Boolean).join(", ") },
    {
      key: "checkOut",
      children: shift.checkOutAt
        ? [time(shift.checkOutAt), shift.checkOutLocation].filter(Boolean).join(", ")
        : t("driverAttendance.notOut"),
    },
    { key: "work", children: shift.checkOutAt ? duration(shift.netWorkMinutes) : t("driverAttendance.counting") },
    {
      key: "breaks",
      children: shift.breaks.length > 0 ? (
        <ul className="plain-list">
          {shift.breaks.map((item) => (
            <li key={item.id}>
              {[breakTime(item), item.durationMinutes == null ? null : duration(item.durationMinutes), item.note?.trim()]
                .filter(Boolean)
                .join(", ")}
            </li>
          ))}
        </ul>
      ) : shift.breakMinutes > 0 ? duration(shift.breakMinutes) : t("driverAttendance.details.noBreak"),
    },
    { key: "overtime", children: duration(shift.overtimeMinutes) },
    {
      key: "truck",
      children: shift.truckId ? (
        <Link to={recordPath(routes.resources.trucks.show, shift.truckId)}>
          {shift.truckNumber ?? t("driverAttendance.details.openTruck")}
        </Link>
      ) : "—",
    },
    {
      key: "trip",
      children: shift.tripId ? (
        <Link to={recordPath(routes.resources.trips.show, shift.tripId)}>{t("driverProfile.values.openTrip")}</Link>
      ) : "—",
    },
    { key: "source", children: t(`driverAttendance.source.${shift.source}`) },
    { key: "note", children: notes.join(". ") || "—" },
    ...(shift.adjustments.length > 0
      ? [{
          key: "adjustments",
          children: (
            <ul className="plain-list">
              {shift.adjustments.map(({ id, reason, requestedAt, requestType, status }) => (
                <li key={id}>
                  {t("driverAttendance.details.adjustment", {
                    action: t(`driverAttendance.adjustmentType.${requestType}`),
                    reason,
                    time: formatDateTimeInZone(requestedAt, ATTENDANCE_TIME_ZONE, locale),
                  })}
                  {status === "APPROVED" ? null : ` (${t(`driverAttendance.adjustmentStatus.${status}`)})`}
                </li>
              ))}
            </ul>
          ),
        }]
      : []),
  ];

  return (
    <Descriptions
      className="resource-detail-view"
      column={1}
      items={items.map((item) => ({ ...item, label: t(`driverAttendance.details.${item.key as string}`) }))}
      size="small"
    />
  );
};

interface ShiftDetailsDrawerProps {
  /** Tên tài xế, khi ngăn mở từ bảng công cả đội. */
  driverName?: string;
  onClose: () => void;
  /** Bỏ trống thì chỉ xem. */
  onEdit?: () => void;
  onVoid?: () => void;
  open: boolean;
  shift?: AttendanceShiftView;
}

export const ShiftDetailsDrawer = ({ driverName, onClose, onEdit, onVoid, open, shift }: ShiftDetailsDrawerProps) => {
  const { t } = useTranslation();
  const { day, status } = useShiftText();
  const isEditable = shift !== undefined && shift.status !== "VOIDED" && onEdit !== undefined;
  return (
    <Drawer
      extra={shift ? <StatusTag {...status(shift)} /> : null}
      footer={isEditable ? (
        <Flex gap={8} justify="end">
          <Button danger onClick={onVoid}>{t("driverAttendance.void.action")}</Button>
          <Button onClick={onEdit} type="primary">
            {t(`driverAttendance.form.${shift.status === "COMPLETED" ? "editTitle" : "closeTitle"}`)}
          </Button>
        </Flex>
      ) : null}
      onClose={onClose}
      open={open}
      title={shift ? [driverName, t("driverAttendance.details.title", { day: day(shift.workDate) })].filter(Boolean).join(", ") : ""}
      width={480}
    >
      {shift ? <ShiftFacts shift={shift} /> : null}
    </Drawer>
  );
};

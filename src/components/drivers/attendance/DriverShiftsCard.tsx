/** Bảng ca làm của một tài xế trong khoảng ngày đang chọn, kèm ghi, sửa và hủy ca. */
import { MoreOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Button, Card, DatePicker, Dropdown, Flex, Skeleton, Table, type TableColumnsType } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ShiftDetailsDrawer } from "@/components/drivers/attendance/ShiftDetails";
import { ShiftFormModal, VoidShiftModal } from "@/components/drivers/attendance/ShiftDialogs";
import { StatusTag } from "@/components/ui/StatusTag";
import { useDriverShifts } from "@/hooks/drivers/useDriverShifts";
import { useShiftText } from "@/hooks/drivers/useShiftText";
import { useDialogSession } from "@/hooks/useDialogSession";
import type { AttendanceShiftView } from "@/types/drivers/driver-attendance.types";
import { apiErrorText } from "@/utils/apiErrorText";
import { resolvePresetRange } from "@/utils/drivers/attendance";
import { displayValue } from "@/utils/formatters/display";
import { DATE_DISPLAY_FORMAT } from "@/utils/forms/dateField";

const PRESETS = ["today", "last7Days", "thisWeek", "thisMonth"] as const;

const DIALOGS = { form: ShiftFormModal, view: ShiftDetailsDrawer, void: VoidShiftModal } as const;

interface ShiftAction {
  kind: keyof typeof DIALOGS;
  shift?: AttendanceShiftView;
}

interface DriverShiftsCardProps {
  canEdit: boolean;
  driverId: string;
}

export const DriverShiftsCard = ({ canEdit, driverId }: DriverShiftsCardProps) => {
  const { t } = useTranslation();
  const { day, duration, status, time } = useShiftText();
  const [range, setRange] = useState(() => resolvePresetRange("thisWeek"));
  const [action, setAction] = useState<ShiftAction>();
  const { id, shown } = useDialogSession(action);
  const { data, error, isError, isFetching, isLoading, refetch } = useDriverShifts(driverId, range);
  const title = (key: string) => t(`driverAttendance.columns.${key}`);

  const columns: TableColumnsType<AttendanceShiftView> = [
    { key: "day", title: title("day"), render: (_, shift) => day(shift.workDate) },
    { key: "checkIn", title: title("checkIn"), render: (_, shift) => time(shift.checkInAt) },
    {
      key: "checkOut",
      title: title("checkOut"),
      render: (_, { checkOutAt }) => (checkOutAt ? time(checkOutAt) : t("driverAttendance.notOut")),
    },
    { align: "right", key: "break", title: title("break"), render: (_, shift) => duration(shift.breakMinutes) },
    {
      align: "right",
      key: "work",
      title: title("work"),
      render: (_, shift) => (shift.checkOutAt ? duration(shift.netWorkMinutes) : t("driverAttendance.counting")),
    },
    { key: "place", title: title("place"), render: (_, shift) => displayValue(shift.checkInLocation) },
    { key: "status", title: title("status"), render: (_, shift) => <StatusTag {...status(shift)} /> },
    {
      key: "actions",
      width: 56,
      render: (_, shift) => (
        <Dropdown
          menu={{
            items: [
              { key: "view", label: t("driverProfile.actions.view"), onClick: () => setAction({ kind: "view", shift }) },
              // Backend chỉ cho sửa ca đã có giờ ra.
              ...(canEdit && shift.status === "COMPLETED"
                ? [{ key: "edit", label: t("driverAttendance.form.editTitle"), onClick: () => setAction({ kind: "form", shift }) }]
                : []),
              ...(canEdit && shift.status !== "VOIDED"
                ? [{ danger: true, key: "void", label: t("driverAttendance.void.action"), onClick: () => setAction({ kind: "void", shift }) }]
                : []),
            ],
          }}
          trigger={["click"]}
        >
          <Button
            aria-label={t("driverProfile.actions.more", { name: day(shift.workDate) })}
            icon={<MoreOutlined />}
            size="small"
            type="text"
          />
        </Dropdown>
      ),
    },
  ];

  const body = () => {
    if (isLoading) return <Skeleton active className="table-card__state" paragraph={{ rows: 4 }} title={false} />;
    if (isError) {
      return (
        <Alert
          action={<Button loading={isFetching} onClick={() => void refetch()} size="small">{t("actions.retry")}</Button>}
          className="table-card__state"
          message={apiErrorText(error, t, t("driverAttendance.loadError"))}
          showIcon
          type="warning"
        />
      );
    }
    return (
      <Table<AttendanceShiftView>
        columns={columns}
        dataSource={data.shifts}
        loading={isFetching && data.shifts.length === 0}
        locale={{ emptyText: t("driverAttendance.empty") }}
        pagination={false}
        rowKey="id"
        scroll={{ x: "max-content" }}
        size="middle"
      />
    );
  };

  const Dialog = DIALOGS[shown?.kind ?? "form"];
  return (
    <Card
      className="table-card"
      extra={
        <Flex align="center" gap={8} wrap>
          <DatePicker.RangePicker
            allowClear={false}
            aria-label={t("driverAttendance.range.label")}
            format={DATE_DISPLAY_FORMAT}
            onChange={(dates) => {
              const [from, to] = dates ?? [];
              if (from && to) setRange({ from: from.format("YYYY-MM-DD"), to: to.format("YYYY-MM-DD") });
            }}
            presets={PRESETS.map((preset) => {
              const { from, to } = resolvePresetRange(preset);
              return { label: t(`driverAttendance.range.${preset}`), value: [dayjs(from), dayjs(to)] };
            })}
            value={[dayjs(range.from), dayjs(range.to)]}
          />
          {canEdit ? (
            <Button icon={<PlusOutlined />} onClick={() => setAction({ kind: "form" })}>
              {t("driverAttendance.form.createTitle")}
            </Button>
          ) : null}
        </Flex>
      }
      title={t("driverAttendance.shifts")}
    >
      {body()}
      {shown ? (
        <Dialog
          driverId={driverId}
          key={id}
          onClose={() => setAction(undefined)}
          open={action !== undefined}
          shift={shown.shift}
        />
      ) : null}
    </Card>
  );
};

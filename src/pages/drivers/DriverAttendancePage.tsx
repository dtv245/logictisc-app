/** Chấm công của cả đội: sửa ca thiếu giờ ra trước ngày tính lương, xem giờ làm theo tuần hoặc tháng. */
import { DownloadOutlined, LeftOutlined, PlusOutlined, RightOutlined } from "@ant-design/icons";
import { useCan } from "@refinedev/core";
import { Alert, Button, Card, Flex, Grid, Segmented, Space, Typography } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { ForgottenShiftAlerts } from "@/components/drivers/attendance/ForgottenShiftAlerts";
import { ShiftActionDialog, type ShiftAction } from "@/components/drivers/attendance/ShiftActionDialog";
import { TeamAttendanceTable } from "@/components/drivers/attendance/TeamAttendanceTable";
import { QueryErrorState } from "@/components/ui/ErrorStates";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAttendanceExport } from "@/hooks/drivers/useAttendanceExport";
import { useForgottenShifts } from "@/hooks/drivers/useForgottenShifts";
import { useShiftText } from "@/hooks/drivers/useShiftText";
import { TEAM_PAGE_SIZE, useTeamAttendance } from "@/hooks/drivers/useTeamAttendance";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { ATTENDANCE_TIME_ZONE, formatDateInZone } from "@/utils/drivers/attendance";
import { nextPeriod, periodAt, previousPeriod, type AttendancePeriod, type AttendanceUnit } from "@/utils/drivers/attendancePeriod";

const TITLE_ID = "attendance-page-title";
const UNITS = ["week", "month"] as const satisfies readonly AttendanceUnit[];
const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** Kỳ và trang đang xem nằm trên thanh địa chỉ, nên quay lại từ hồ sơ tài xế vẫn đúng chỗ. */
const usePeriod = () => {
  const [params, setParams] = useSearchParams();
  const today = formatDateInZone(new Date(), ATTENDANCE_TIME_ZONE);
  const date = params.get("date") ?? "";
  const unit: AttendanceUnit = params.get("unit") === "month" ? "month" : "week";
  const period = periodAt(unit, DATE_PATTERN.test(date) ? date : today);

  return {
    isCurrent: period.from <= today && today <= period.to,
    openCurrent: (next: AttendanceUnit) => setParams(next === "week" ? {} : { unit: next }),
    openPage: (page: number) => setParams((current) => {
      const next = new URLSearchParams(current);
      next.set("page", String(page));
      return next;
    }),
    openPeriod: ({ from, unit: next }: AttendancePeriod) => setParams({ date: from, unit: next }),
    page: Math.max(1, Math.trunc(Number(params.get("page"))) || 1),
    period,
  };
};

interface PeriodSwitchProps {
  label: string;
  onChange: (period: AttendancePeriod) => void;
  period: AttendancePeriod;
}

const PeriodSwitch = ({ label, onChange, period }: PeriodSwitchProps) => {
  const { t } = useTranslation();
  // Trên điện thoại hai nút chỉ còn mũi tên để khoảng ngày nằm gọn trên một hàng.
  const { sm: hasRoom = true } = Grid.useBreakpoint();
  const step = (direction: "next" | "previous") => {
    const name = t(`driverAttendance.team.${direction}.${period.unit}`);
    return {
      "aria-label": name,
      children: hasRoom ? name : undefined,
      onClick: () => onChange(direction === "next" ? nextPeriod(period) : previousPeriod(period)),
    };
  };
  return (
    <Space>
      <Button {...step("previous")} icon={<LeftOutlined />} />
      <Typography.Text strong>{label}</Typography.Text>
      <Button {...step("next")} icon={<RightOutlined />} iconPosition="end" />
    </Space>
  );
};

export const DriverAttendancePage = () => {
  const { t } = useTranslation();
  const text = (key: string) => t(`driverAttendance.team.${key}`);
  const canEdit = useCan({ action: "edit", resource: "drivers" }).data?.can === true;
  const { isCurrent, openCurrent, openPage, openPeriod, page, period } = usePeriod();
  const [action, setAction] = useState<ShiftAction>();
  const { exportRange, isExporting } = useAttendanceExport();
  const { period: periodText } = useShiftText();
  const forgotten = useForgottenShifts();
  const team = useTeamAttendance(period, page);
  const retry = <Button loading={team.isFetching} onClick={team.refetch} size="small">{t("actions.retry")}</Button>;

  return (
    <main aria-labelledby={TITLE_ID} className="resource-list-page">
      <PageHeader
        breadcrumb={[t("navigation.zones.fleet"), text("title")]}
        extra={
          <Flex gap={8} wrap>
            <Button
              disabled={team.total === 0}
              icon={<DownloadOutlined />}
              loading={isExporting}
              onClick={() => void exportRange(period)}
            >
              {text("export.button")}
            </Button>
            {canEdit ? (
              <Button icon={<PlusOutlined />} onClick={() => setAction({ kind: "form" })} type="primary">
                {t("driverAttendance.form.createTitle")}
              </Button>
            ) : null}
          </Flex>
        }
        id={TITLE_ID}
        showTitle
        title={text("title")}
      />

      {forgotten.isError && !team.isError ? (
        <Alert
          action={
            <Button loading={forgotten.isFetching} onClick={() => void forgotten.refetch()} size="small">{t("actions.retry")}</Button>
          }
          message={t("driverAttendance.forgotten.loadError")}
          showIcon
          type="warning"
        />
      ) : null}
      <ForgottenShiftAlerts canEdit={canEdit} items={forgotten.data ?? []} onAction={setAction} />

      <Card
        className="table-card"
        extra={
          <PeriodSwitch label={periodText(period)} onChange={openPeriod} period={period} />
        }
        title={
          <Segmented<AttendanceUnit | "">
            aria-label={t("driverAttendance.range.label")}
            onChange={(unit) => openCurrent(unit === "month" ? "month" : "week")}
            options={UNITS.map((unit) => ({ label: text(`current.${unit}`), value: unit }))}
            // Đang xem tuần hoặc tháng khác thì không đánh dấu mục nào, bấm vào là về kỳ này.
            value={isCurrent ? period.unit : ""}
          />
        }
      >
        {team.isError ? (
          <QueryErrorState
            description={apiErrorText(team.error, t, t("driverAttendance.loadError"))}
            onRetry={team.refetch}
            retrying={team.isFetching}
          />
        ) : (
          <>
            {team.failedCount > 0 ? (
              <Alert
                action={retry}
                className="table-card__state"
                message={t("driverAttendance.team.partial", { count: team.failedCount })}
                showIcon
                type="warning"
              />
            ) : null}
            <TeamAttendanceTable
              loading={team.isLoading}
              onOpen={setAction}
              pagination={{
                current: page,
                hideOnSinglePage: true,
                onChange: openPage,
                pageSize: TEAM_PAGE_SIZE,
                showSizeChanger: false,
                total: team.total,
              }}
              period={period}
              rows={team.rows}
            />
            <Typography.Paragraph className="table-card__note" type="secondary">{text(`note.${period.unit}`)}</Typography.Paragraph>
          </>
        )}
      </Card>
      <ShiftActionDialog action={action} canEdit={canEdit} onChange={setAction} />
    </main>
  );
};

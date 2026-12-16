import { Card, Col, Row, Statistic, Tag } from "antd";
import { useTranslation } from "react-i18next";

import type { AttendanceSummaryView } from "@/types/drivers/driver-attendance.types";
import { formatDurationMinutes } from "@/utils/drivers/attendance";

export interface DriverAttendanceSummaryCardsProps {
  summary: AttendanceSummaryView;
}

export function DriverAttendanceSummaryCards({ summary }: DriverAttendanceSummaryCardsProps) {
  const { t, i18n } = useTranslation();
  const cards = [
    {
      key: "totalShifts",
      title: t("driverAttendance.summary.totalShifts"),
      value: summary.totalShifts,
      suffix: (
        <Tag style={{ marginInlineStart: 6 }}>
          {t("driverAttendance.summary.completedShifts")}: {summary.completedShifts}
        </Tag>
      ),
    },
    {
      key: "netWork",
      title: t("driverAttendance.summary.netWork"),
      value: formatDurationMinutes(summary.totalNetWorkMinutes, i18n.language),
    },
    {
      key: "breakTime",
      title: t("driverAttendance.summary.breakTime"),
      value: formatDurationMinutes(summary.totalBreakMinutes, i18n.language),
    },
    {
      key: "overtime",
      title: t("driverAttendance.summary.overtime"),
      value: formatDurationMinutes(summary.totalOvertimeMinutes, i18n.language),
    },
  ];

  return (
    <Row gutter={[12, 12]}>
      {cards.map((card) => (
        <Col key={card.key} xs={12} md={6}>
          <Card size="small" data-testid={`attendance-kpi-${card.key}`}>
            <Statistic
              title={card.title}
              value={card.value}
              suffix={card.suffix}
              valueStyle={card.key === "overtime" && summary.totalOvertimeMinutes > 0
                ? { color: "#7c3aed" }
                : undefined}
            />
          </Card>
        </Col>
      ))}
    </Row>
  );
}

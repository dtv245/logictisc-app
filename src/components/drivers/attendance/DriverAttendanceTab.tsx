/** Tab Chấm công của hồ sơ tài xế: các ca trong khoảng ngày, tổng của tháng và ca hôm nay. */
import { Col, Flex, Row } from "antd";

import { DriverMonthCard, DriverTodayCard } from "@/components/drivers/attendance/DriverMonthCards";
import { DriverShiftsCard } from "@/components/drivers/attendance/DriverShiftsCard";
import type { DriverHours } from "@/hooks/drivers/useDriverHours";

interface DriverAttendanceTabProps {
  canEdit: boolean;
  driverId: string;
  hours: DriverHours;
  leaveDays?: number | string | null;
}

export const DriverAttendanceTab = ({ canEdit, driverId, hours, leaveDays }: DriverAttendanceTabProps) => (
  <Row gutter={[16, 16]}>
    <Col lg={16} xs={24}>
      <DriverShiftsCard canEdit={canEdit} driverId={driverId} />
    </Col>
    <Col lg={8} xs={24}>
      <Flex gap={16} vertical>
        <DriverMonthCard hours={hours} leaveDays={leaveDays} />
        <DriverTodayCard hours={hours} />
      </Flex>
    </Col>
  </Row>
);

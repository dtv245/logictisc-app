/**
 * Hồ sơ nhân sự của tài xế, mở từ bảng lương. Người làm lương không được xem danh sách tài xế nên
 * chỉ có hợp đồng, bảo hiểm, người phụ thuộc, tài khoản nhận lương và quyết toán; ai xem được hồ sơ
 * đầy đủ thì chuyển thẳng tới đó.
 */
import { useCan } from "@refinedev/core";
import { Card, Col, Flex, Row, Skeleton } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate, useParams } from "react-router-dom";

import { DriverPapersTab } from "@/components/drivers/profile/DriverPapersTab";
import { DriverPayCard, DriverSettlementsCard } from "@/components/drivers/profile/DriverPayrollTab";
import { DriverRecordDialog } from "@/components/drivers/profile/DriverRecordDialog";
import { BankAccountsCard, DependentsCard } from "@/components/drivers/profile/HrCards";
import { ForbiddenState, NotFoundState } from "@/components/ui/ErrorStates";
import { PageHeader } from "@/components/ui/PageHeader";
import { recordPath, routes } from "@/constants/routes";
import { HR_PAPERS } from "@/hooks/drivers/useDriverPapers";
import { useSettlements } from "@/hooks/settlements/settlement.query";
import type { DriverRecordAction } from "@/types/drivers/driverRecordAction.types";

const HrProfile = ({ driverId }: { driverId: string }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [action, setAction] = useState<DriverRecordAction>();
  const name = useSettlements({ driverId }).settlements.find(({ driverName }) => driverName)?.driverName;
  const title = name ?? t("driverProfile.hrTitle");
  const shared = { driverId, onAction: setAction };

  return (
    <main className="resource-list-page" data-testid="driver-hr-page">
      <PageHeader
        breadcrumb={[t("navigation.zones.payroll"), t("driverProfile.hrTitle"), ...(name ? [name] : [])]}
        onBack={() => navigate(-1)}
        showTitle
        title={title}
      />
      <Row gutter={[16, 16]}>
        <Col lg={16} xs={24}>
          <Flex gap={16} vertical>
            <DriverPapersTab {...shared} sections={HR_PAPERS} />
            <DependentsCard {...shared} />
            <DriverSettlementsCard driverId={driverId} />
          </Flex>
        </Col>
        <Col lg={8} xs={24}>
          <Flex gap={16} vertical>
            <BankAccountsCard {...shared} />
            <DriverPayCard driverId={driverId} />
          </Flex>
        </Col>
      </Row>
      <DriverRecordDialog action={action} driverId={driverId} onClose={() => setAction(undefined)} />
    </main>
  );
};

export const DriverPayrollProfilePage = () => {
  const { driverId } = useParams<{ driverId: string }>();
  const full = useCan({ action: "show", resource: "drivers" });
  const hr = useCan({ action: "DRIVER_PAYROLL_PROFILE_VIEW", resource: "drivers" });

  if (!driverId) return <NotFoundState />;
  if (!full.data || !hr.data) return <Card><Skeleton active paragraph={{ rows: 6 }} /></Card>;
  if (full.data.can) return <Navigate replace to={`${recordPath(routes.resources.drivers.show, driverId)}?tab=payroll`} />;
  return hr.data.can ? <HrProfile driverId={driverId} /> : <ForbiddenState />;
};

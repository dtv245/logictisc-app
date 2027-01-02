/** Quyết toán của tài xế theo từng kỳ lương; bấm một dòng để kiểm tra và duyệt. */
import { CalculatorOutlined } from "@ant-design/icons";
import { CanAccess } from "@refinedev/core";
import { Button, Flex } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { PayPeriodCreateButton } from "@/components/crud/PayPeriodCreateButton";
import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { CalculateSettlementModal } from "@/components/settlements/CalculateSettlementModal";
import { settlementColumns } from "@/components/settlements/settlement.columns";
import { LinkButton } from "@/components/ui/LinkButton";
import { routes, settlementPath } from "@/constants/routes";
import { usePayPeriods } from "@/hooks/settlements/settlement.query";
import { useSettlementDrivers } from "@/hooks/settlements/useSettlementDrivers";
import { useSettlementText } from "@/hooks/settlements/useSettlementText";
import type { DriverSettlementView } from "@/types/settlements/settlement.dto";

export const SettlementList = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { periodText } = useSettlementText();
  const { payPeriods } = usePayPeriods();
  const { choices } = useSettlementDrivers();
  const [isCalculating, setIsCalculating] = useState(false);
  const openSettlement = (id: number | string) => navigate(settlementPath(String(id)));

  return (
    <>
      <ResourceListPage<DriverSettlementView>
        columns={settlementColumns}
        filterOptions={{
          driverId: choices,
          payPeriodId: payPeriods.map((period) => ({ label: periodText(period), value: period.id })),
        }}
        headerButtons={
          <Flex gap={8} wrap>
            <CanAccess action="POLICY_VIEW" resource="driver-pay-policies">
              <LinkButton to={routes.resources.settlements.policies}>{t("driverSettlements.policies")}</LinkButton>
            </CanAccess>
            <PayPeriodCreateButton />
            <CanAccess action="SETTLEMENT_CALCULATE" resource="settlements">
              <Button icon={<CalculatorOutlined />} onClick={() => setIsCalculating(true)} type="primary">
                {t("driverSettlements.calculate")}
              </Button>
            </CanAccess>
          </Flex>
        }
        onOpen={openSettlement}
        resource="settlements"
      />
      <CalculateSettlementModal
        onClose={() => setIsCalculating(false)}
        onSuccess={({ id }) => openSettlement(id)}
        open={isCalculating}
      />
    </>
  );
};

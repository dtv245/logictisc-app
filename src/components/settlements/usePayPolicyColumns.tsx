import { useCallback, useMemo, type Dispatch, type SetStateAction } from "react";
import { CanAccess } from "@refinedev/core";
import { Button, Space, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { HistoryOutlined, PlusOutlined, EyeOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import type { DriverPayPolicyView } from "@/types/drivers/driverPayPolicy.dto";
import { formatPercentDisplay } from "@/utils/drivers/driverPayPolicy";

const { Text } = Typography;

interface UsePayPolicyColumnsOptions {
  groupedPolicies: Map<string, DriverPayPolicyView[]>;
  setHistoryTargetCode: Dispatch<SetStateAction<string | null>>;
  setVersionTargetPolicy: Dispatch<SetStateAction<DriverPayPolicyView | null>>;
}

/** Cột của bảng chính sách lương. */
export const usePayPolicyColumns = ({
  groupedPolicies,
  setHistoryTargetCode,
  setVersionTargetPolicy,
}: UsePayPolicyColumnsOptions) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const renderRateSummary = useCallback((record: DriverPayPolicyView) => {
    switch (record.payMethod) {
      case "PER_MILE":
        return `${record.perMileRate ?? 0} ${record.currency}/mi`;
      case "PER_LOAD":
        return `${record.perLoadRate ?? 0} ${record.currency}/load`;
      case "PERCENT_REVENUE":
        return `${formatPercentDisplay(record.revenuePercentage)} of ${record.revenueBasis || "INVOICE"}`;
      case "HOURLY":
        return `${record.hourlyRate ?? 0} ${record.currency}/hr`;
      case "DAILY":
        return `${record.dailyRate ?? 0} ${record.currency}/day`;
      case "FLAT_RATE":
        return `${record.flatRate ?? 0} ${record.currency} flat`;
      default:
        return "-";
    }
  }, []);

  return useMemo<ColumnsType<DriverPayPolicyView>>(() => [
    {
      title: t("settlements.policyCode", "Policy Code"),
      dataIndex: "policyCode",
      key: "policyCode",
      width: 140,
      minWidth: 120,
      render: (code: string) => <Text strong className="break-all">{code}</Text>,
    },
    {
      title: t("settlements.policyName", "Policy Name"),
      dataIndex: "name",
      key: "name",
      width: 180,
      minWidth: 150,
      ellipsis: true,
    },
    {
      title: t("settlements.scope", "Driver Scope"),
      key: "scope",
      width: 160,
      minWidth: 140,
      render: (_, record) =>
        record.driverId ? (
          <Tag color="purple">{t("settlements.specificDriver", "Specific Driver")}</Tag>
        ) : (
          <Tag color="cyan">{t("settlements.defaultAllDrivers", "Default (All Drivers)")}</Tag>
        ),
    },
    {
      title: t("settlements.payMethod", "Pay Method"),
      dataIndex: "payMethod",
      key: "payMethod",
      width: 130,
      minWidth: 110,
      render: (method: string) => <Tag color="blue">{method}</Tag>,
    },
    {
      title: t("settlements.rate", "Current Rate"),
      key: "rate",
      width: 180,
      minWidth: 150,
      render: (_, record) => <Text className="break-word">{renderRateSummary(record)}</Text>,
    },
    {
      title: t("settlements.latestVersion", "Latest Version"),
      dataIndex: "policyVersion",
      key: "policyVersion",
      width: 130,
      minWidth: 110,
      render: (version: number, record) => {
        const totalVersions = groupedPolicies.get(record.policyCode)?.length ?? 1;
        return (
          <Space size={4} wrap>
            <Tag color="geekblue">v{version}</Tag>
            {totalVersions > 1 && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                ({totalVersions} {t("settlements.versionsCount", "versions")})
              </Text>
            )}
          </Space>
        );
      },
    },
    {
      title: t("settlements.effectiveFrom", "Effective From"),
      dataIndex: "effectiveFrom",
      key: "effectiveFrom",
      width: 140,
      minWidth: 120,
    },
    {
      title: t("settlements.actions", "Actions"),
      key: "actions",
      width: 280,
      minWidth: 260,
      fixed: "right",
      render: (_, record) => (
        <Space size="small" wrap>
          <Button
            size="small"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/settlements/policies/${record.id}`)}
          >
            {t("settlements.viewDetails", "View")}
          </Button>
          <Button
            size="small"
            icon={<HistoryOutlined />}
            onClick={() => setHistoryTargetCode(record.policyCode)}
          >
            {t("settlements.historyAction", "History")}
          </Button>
          <CanAccess resource="driver-pay-policies" action="POLICY_NEW_VERSION">
          <Button
            size="small"
            type="primary"
            ghost
            icon={<PlusOutlined />}
            onClick={() => setVersionTargetPolicy(record)}
          >
            {t("settlements.newVersionAction", "New Version")}
          </Button>
          </CanAccess>
        </Space>
      ),
    },
  ], [groupedPolicies, navigate, renderRateSummary, setHistoryTargetCode, setVersionTargetPolicy, t]);
};

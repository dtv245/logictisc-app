import { useMemo } from "react";
import { CanAccess } from "@refinedev/core";
import { Button, Space, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { HistoryOutlined, PlusOutlined, EyeOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import type { DriverPayPolicyView, PayMethod } from "@/types/drivers/driverPayPolicy.dto";
import { formatPayRate } from "@/utils/drivers/driverPayPolicy";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

const { Text } = Typography;

interface UsePayPolicyColumnsOptions {
  groupedPolicies: Map<string, DriverPayPolicyView[]>;
  onCreateVersion: (policy: DriverPayPolicyView) => void;
  onOpenHistory: (policyCode: string) => void;
}

/** Cột của bảng chính sách lương. */
export const usePayPolicyColumns = ({
  groupedPolicies,
  onCreateVersion,
  onOpenHistory,
}: UsePayPolicyColumnsOptions) => {
  const { i18n, t } = useTranslation();
  const navigate = useNavigate();
  const locale = toIntlLocale(i18n.language);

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
      render: (method: PayMethod) => <Tag color="blue">{t(`settlements.payMethods.${method}`)}</Tag>,
    },
    {
      title: t("settlements.rate", "Current Rate"),
      key: "rate",
      width: 180,
      minWidth: 150,
      render: (_, record) => <Text className="break-word">{formatPayRate(record, t, locale)}</Text>,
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
      render: (day: string) => formatDateOnly(day, { locale }),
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
            onClick={() => onOpenHistory(record.policyCode)}
          >
            {t("settlements.historyAction", "History")}
          </Button>
          <CanAccess resource="driver-pay-policies" action="POLICY_NEW_VERSION">
          <Button
            size="small"
            type="primary"
            ghost
            icon={<PlusOutlined />}
            onClick={() => onCreateVersion(record)}
          >
            {t("settlements.newVersionAction", "New Version")}
          </Button>
          </CanAccess>
        </Space>
      ),
    },
  ], [groupedPolicies, locale, navigate, onCreateVersion, onOpenHistory, t]);
};

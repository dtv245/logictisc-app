import React from "react";
import { Button, Space, Table, Tag, Tooltip, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { PlusOutlined, HistoryOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import type { DriverPayPolicyView, PayMethod } from "@/types/drivers/driverPayPolicy.dto";
import { formatPayRate } from "@/utils/drivers/driverPayPolicy";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

const { Text } = Typography;

export interface DriverPayPolicyVersionHistoryProps {
  policyCode: string;
  versions: DriverPayPolicyView[];
  onSelectVersion?: (version: DriverPayPolicyView) => void;
  onCreateNewVersion?: (latestVersion: DriverPayPolicyView) => void;
  selectedVersionId?: string;
}

export const DriverPayPolicyVersionHistory: React.FC<DriverPayPolicyVersionHistoryProps> = ({
  policyCode,
  versions,
  onSelectVersion,
  onCreateNewVersion,
  selectedVersionId,
}) => {
  const { i18n, t } = useTranslation();
  const locale = toIntlLocale(i18n.language);

  // Sort versions descending by policyVersion (highest version first)
  const sortedVersions = [...versions].sort(
    (a, b) => b.policyVersion - a.policyVersion
  );

  const latestVersion = sortedVersions[0] ?? null;

  const columns: ColumnsType<DriverPayPolicyView> = [
    {
      title: t("settlements.version", "Version"),
      dataIndex: "policyVersion",
      key: "policyVersion",
      width: 100,
      render: (version: number, record: DriverPayPolicyView) => {
        const isLatest = latestVersion?.id === record.id;
        return (
          <Space size={4}>
            <Tag color={isLatest ? "blue" : "default"}>v{version}</Tag>
            {isLatest && <StatusTag label={t("settlements.latest", "Latest")} tone="success" />}
          </Space>
        );
      },
    },
    {
      title: t("settlements.policyName", "Name"),
      dataIndex: "name",
      key: "name",
    },
    {
      title: t("settlements.payMethod", "Pay Method"),
      dataIndex: "payMethod",
      key: "payMethod",
      render: (method: PayMethod) => <Tag>{t(`settlements.payMethods.${method}`)}</Tag>,
    },
    {
      title: t("settlements.rateSummary", "Rate & Basis"),
      key: "rateSummary",
      render: (_, record) => <Text strong>{formatPayRate(record, t, locale)}</Text>,
    },
    {
      title: t("settlements.effectiveValidity", "Effective Period"),
      key: "validity",
      render: (_, record) => (
        <span>
          {formatDateOnly(record.effectiveFrom, { locale })} –{" "}
          {formatDateOnly(record.effectiveTo, { fallback: t("settlements.indefinite", "Present"), locale })}
        </span>
      ),
    },
    {
      title: t("settlements.status", "Status"),
      key: "status",
      width: 120,
      render: (_, record) => {
        const isLatest = latestVersion?.id === record.id;
        if (!record.active) {
          return <StatusTag label={t("settlements.inactive", "Inactive")} />;
        }
        return isLatest ? (
          <StatusTag label={t("settlements.active", "Active")} tone="success" />
        ) : (
          <StatusTag label={t("settlements.historicalArchived", "Archived (Read-Only)")} />
        );
      },
    },
    {
      title: t("settlements.actions", "Actions"),
      key: "actions",
      width: 180,
      render: (_, record) => {
        const isLatest = latestVersion?.id === record.id;
        return (
          <Space size="small">
            {onSelectVersion && (
              <Button
                size="small"
                type={selectedVersionId === record.id ? "primary" : "default"}
                onClick={() => onSelectVersion(record)}
              >
                {t("settlements.viewDetails", "View")}
              </Button>
            )}
            {isLatest ? (
              <Button
                size="small"
                type="dashed"
                icon={<PlusOutlined />}
                onClick={() => onCreateNewVersion?.(record)}
              >
                {t("settlements.newVersionAction", "New Version")}
              </Button>
            ) : (
              <Tooltip title={t("settlements.onlyLatestCanSpawnVersion", "Historical versions cannot spawn new versions. Use the latest version.")}>
                <Button size="small" disabled icon={<HistoryOutlined />}>
                  {t("settlements.readOnly", "Read-Only")}
                </Button>
              </Tooltip>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <Table<DriverPayPolicyView>
      aria-label={`Policy version history for ${policyCode}`}
      rowKey="id"
      columns={columns}
      dataSource={sortedVersions}
      pagination={false}
      size="middle"
      rowClassName={(record) => (record.id === selectedVersionId ? "ant-table-row-selected" : "")}
    />
  );
};

/** Các phiên bản của một mã chính sách, mới nhất trước. Chỉ bản mới nhất được tạo bản kế tiếp. */
import { CanAccess } from "@refinedev/core";
import { Button, Flex, Table, Tooltip, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import type { DriverPayPolicyView } from "@/types/drivers/driverPayPolicy.dto";
import { formatPayRate } from "@/utils/drivers/driverPayPolicy";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

export interface DriverPayPolicyVersionHistoryProps {
  /** Bỏ trống khi trang đã có nút tạo phiên bản riêng. */
  onCreateNewVersion?: (latestVersion: DriverPayPolicyView) => void;
  onSelectVersion: (version: DriverPayPolicyView) => void;
  policyCode: string;
  /** Phiên bản đang mở trên trang: dòng được tô và không có nút xem. */
  selectedVersionId?: string;
  versions: readonly DriverPayPolicyView[];
}

export const DriverPayPolicyVersionHistory = ({
  onCreateNewVersion,
  onSelectVersion,
  policyCode,
  selectedVersionId,
  versions,
}: DriverPayPolicyVersionHistoryProps) => {
  const { i18n, t } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  const sortedVersions = [...versions].sort((left, right) => right.policyVersion - left.policyVersion);
  const isLatest = ({ id }: DriverPayPolicyView) => id === sortedVersions[0]?.id;

  const columns: ColumnsType<DriverPayPolicyView> = [
    {
      key: "policyVersion",
      render: (_, policy) => (
        <Flex align="center" gap={8}>
          v{policy.policyVersion}
          {isLatest(policy) ? <StatusTag label={t("settlements.latest")} tone="success" /> : null}
        </Flex>
      ),
      title: t("settlements.version"),
    },
    { dataIndex: "name", key: "name", title: t("settlements.policyName") },
    {
      key: "rateSummary",
      render: (_, policy) => (
        <TwoLineCell
          main={formatPayRate(policy, t, locale)}
          sub={t(`settlements.payMethods.${policy.payMethod}`)}
        />
      ),
      title: t("settlements.rateSummary"),
    },
    {
      key: "validity",
      render: (_, { effectiveFrom, effectiveTo }) =>
        `${formatDateOnly(effectiveFrom, { locale })} – ${formatDateOnly(effectiveTo, { fallback: t("settlements.indefinite"), locale })}`,
      title: t("settlements.effectiveValidity"),
    },
    {
      key: "status",
      render: (_, policy) => {
        if (!policy.active) return <StatusTag label={t("settlements.inactive")} />;
        return isLatest(policy)
          ? <StatusTag label={t("settlements.active")} tone="success" />
          : <StatusTag label={t("settlements.historicalArchived")} />;
      },
      title: t("settlements.status"),
    },
    {
      key: "actions",
      render: (_, policy) => (
        <Flex align="center" gap={4}>
          {policy.id === selectedVersionId ? null : (
            <Button onClick={() => onSelectVersion(policy)} size="small" type="link">
              {t("settlements.viewDetails")}
            </Button>
          )}
          {isLatest(policy) ? (
            onCreateNewVersion ? (
              <CanAccess action="POLICY_NEW_VERSION" resource="driver-pay-policies">
                <Button onClick={() => onCreateNewVersion(policy)} size="small" type="link">
                  {t("settlements.newVersionAction")}
                </Button>
              </CanAccess>
            ) : null
          ) : (
            <Tooltip title={t("settlements.onlyLatestCanSpawnVersion")}>
              <Typography.Text type="secondary">{t("settlements.readOnly")}</Typography.Text>
            </Tooltip>
          )}
        </Flex>
      ),
      title: t("settlements.actions"),
    },
  ];

  return (
    <Table<DriverPayPolicyView>
      aria-label={`${t("settlements.versionHistoryTitle")}: ${policyCode}`}
      columns={columns}
      dataSource={sortedVersions}
      pagination={false}
      rowClassName={({ id }) => (id === selectedVersionId ? "ant-table-row-selected" : "")}
      rowKey="id"
      scroll={{ x: "max-content" }}
      size="middle"
    />
  );
};

import React, { useMemo, useState } from "react";
import { CanAccess, useOne } from "@refinedev/core";
import {
  Alert,
  Badge,
  Button,
  Card,
  Descriptions,
  Space,
  Spin,
  Tag,
  Typography,
} from "antd";
import { ArrowLeftOutlined, PlusOutlined, HistoryOutlined } from "@ant-design/icons";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import {
  useDriverPayPolicies,
  useDriverPayPolicy,
  useDriverPayPolicyMutations,
} from "@/hooks/settlements/driverPayPolicy.query";
import { DriverPayPolicyModal } from "@/components/settlements/DriverPayPolicyModal";
import { DriverPayPolicyVersionHistory } from "@/components/settlements/DriverPayPolicyVersionHistory";
import type { RelationRecord } from "@/types/crud/resourceForm.types";
import { type DriverPayPolicyRequest } from "@/types/drivers/driverPayPolicy.dto";
import { formatPayRate, formatRate } from "@/utils/drivers/driverPayPolicy";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { EMPTY_VALUE_PLACEHOLDER } from "@/utils/formatters/display";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { driverLabel } from "@/utils/forms/relationLabels";
import "./Settlements.scss";

const { Text } = Typography;

/** Backend chỉ trả về id của tài xế nên phải đọc thêm hồ sơ để hiện tên. */
const PolicyDriverTag = ({ driverId }: { driverId: string }) => {
  const { t } = useTranslation();
  const { data } = useOne({ resource: "drivers", id: driverId });
  return (
    <Tag color="purple" style={{ whiteSpace: "normal" }}>
      {data?.data ? driverLabel(data.data as RelationRecord) : t("settlements.specificDriver")}
    </Tag>
  );
};

export const DriverPayPolicyShow: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { i18n, t } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  const navigate = useNavigate();

  const {
    policy,
    isLoading: isPolicyLoading,
    isError: isPolicyError,
    error: policyError,
    refetch: refetchPolicy,
  } = useDriverPayPolicy(id);
  const { policies, refetch: refetchList } = useDriverPayPolicies();
  const { createNewVersion, isSubmitting } = useDriverPayPolicyMutations();

  const [isVersionModalOpen, setIsVersionModalOpen] = useState(false);

  // Find all versions for this policy code
  const relatedVersions = useMemo(() => {
    if (!policy) return [];
    return policies
      .filter((p) => p.policyCode === policy.policyCode)
      .sort((a, b) => b.policyVersion - a.policyVersion);
  }, [policies, policy]);

  const latestVersion = relatedVersions[0] ?? policy;
  const isLatest = Boolean(policy && latestVersion && policy.id === latestVersion.id);

  const handleNewVersionSubmit = async (request: DriverPayPolicyRequest) => {
    if (!latestVersion) return false;
    const created = await createNewVersion(latestVersion.id, request);
    if (!created) return false;
    setIsVersionModalOpen(false);
    refetchPolicy();
    refetchList();
    navigate(`/settlements/policies/${created.id}`);
    return true;
  };

  if (isPolicyLoading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", padding: 80 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (isPolicyError) {
    if (policyError?.statusCode === 403) {
      return (
        <div style={{ padding: 24 }}>
          <ForbiddenState />
        </div>
      );
    }
    if (policyError?.statusCode !== 404) {
      return (
        <div style={{ padding: 24 }}>
          <QueryErrorState
            description={policyError?.message}
            onRetry={() => void refetchPolicy()}
            retrying={isPolicyLoading}
          />
        </div>
      );
    }
  }

  if (!policy) {
    return (
      <div style={{ padding: 24 }}>
        <Alert
          type="error"
          message={t("settlements.policyNotFound", "Policy not found")}
          description={
            <Button
              type="link"
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate("/settlements/policies")}
            >
              {t("settlements.backToPolicies", "Back to Policies")}
            </Button>
          }
        />
      </div>
    );
  }

  const { currency } = policy;
  const day = (value: string | null, fallback?: string) => formatDateOnly(value, { fallback, locale });
  const minutes = (value: number | null) =>
    value === null ? EMPTY_VALUE_PLACEHOLDER : `${value} ${t("settlements.units.MINUTE")}`;

  return (
    <div className="settlements-container">
      {/* Top action bar */}
      <Space wrap style={{ marginBottom: 16, width: "100%" }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate("/settlements/policies")}
        >
          {t("settlements.backToPolicies", "Back to Policies")}
        </Button>
        {isLatest ? (
          <CanAccess resource="driver-pay-policies" action="POLICY_NEW_VERSION">
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setIsVersionModalOpen(true)}
          >
            {t("settlements.newVersionAction", "Create New Version")}
          </Button>
          </CanAccess>
        ) : (
          <Button
            type="default"
            icon={<HistoryOutlined />}
            onClick={() => {
              if (latestVersion) {
                navigate(`/settlements/policies/${latestVersion.id}`);
              }
            }}
          >
            {t(
              "settlements.goToLatestVersion",
              `Go to Latest Version (v${latestVersion?.policyVersion})`
            )}
          </Button>
        )}
      </Space>

      {/* Historical version warning */}
      {!isLatest && latestVersion && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 20 }}
          message={
            <span>
              {t(
                "settlements.historicalNotice",
                `This is an archived version (v${policy.policyVersion}). Historical policy versions are strictly immutable.`
              )}
            </span>
          }
          description={
            <span>
              {t(
                "settlements.historicalDetails",
                `The active version is v${latestVersion.policyVersion}. New versions must be created from the latest version.`
              )}
            </span>
          }
        />
      )}

      {/* Policy Details Card */}
      <Card
        title={
          <div className="policy-show__title-space">
            <span className="policy-show__title-text">{policy.name}</span>
            <Tag color="geekblue">v{policy.policyVersion}</Tag>
            {isLatest ? (
              <Badge status="success" text={t("settlements.latest", "Latest / Active")} />
            ) : (
              <Tag color="warning">{t("settlements.archived", "Archived (Read-Only)")}</Tag>
            )}
          </div>
        }
        variant="borderless"
        className="settlement-card"
        style={{ marginBottom: 24 }}
      >
        <Descriptions bordered column={{ xs: 1, sm: 2, md: 3 }} className="settlement-descriptions">
          <Descriptions.Item label={t("settlements.policyCode", "Policy Code")}>
            <Text strong copyable className="break-all">
              {policy.policyCode}
            </Text>
          </Descriptions.Item>
          <Descriptions.Item label={t("settlements.scope", "Driver Scope")}>
            {policy.driverId ? (
              <PolicyDriverTag driverId={policy.driverId} />
            ) : (
              <Tag color="cyan">{t("settlements.defaultAllDrivers", "Default (All Drivers)")}</Tag>
            )}
          </Descriptions.Item>
          <Descriptions.Item label={t("settlements.payMethod", "Pay Method")}>
            <Tag color="blue">{t(`settlements.payMethods.${policy.payMethod}`)}</Tag>
          </Descriptions.Item>

          <Descriptions.Item label={t("settlements.primaryRate", "Compensation Rate")} span={2}>
            <Text strong className="break-word" style={{ fontSize: 16 }}>
              {formatPayRate(policy, t, locale)}
            </Text>
          </Descriptions.Item>
          <Descriptions.Item label={t("settlements.currency", "Currency")}>
            {currency}
          </Descriptions.Item>

          <Descriptions.Item label={t("settlements.effectiveFrom", "Effective From")}>
            <span className="tabular-nums">{day(policy.effectiveFrom)}</span>
          </Descriptions.Item>
          <Descriptions.Item label={t("settlements.effectiveTo", "Effective To")}>
            <span className="tabular-nums">{day(policy.effectiveTo, t("settlements.indefinite", "Present / Indefinite"))}</span>
          </Descriptions.Item>
          <Descriptions.Item label={t("settlements.status", "Active Status")}>
            {policy.active ? (
              <Tag color="success">{t("settlements.active", "Active")}</Tag>
            ) : (
              <Tag color="error">{t("settlements.inactive", "Inactive")}</Tag>
            )}
          </Descriptions.Item>

          <Descriptions.Item label={t("settlements.detentionRate", "Detention Rate")}>
            <span className="tabular-nums">{formatRate(policy.detentionRate, { currency, locale, unit: t("settlements.units.HOUR") })}</span>
          </Descriptions.Item>
          <Descriptions.Item label={t("settlements.detentionFreeMinutes", "Detention Free Time")}>
            <span className="tabular-nums">{minutes(policy.detentionFreeMinutes)}</span>
          </Descriptions.Item>
          <Descriptions.Item label={t("settlements.detentionBlockMinutes", "Detention Block")}>
            <span className="tabular-nums">{minutes(policy.detentionBlockMinutes)}</span>
          </Descriptions.Item>

          <Descriptions.Item label={t("settlements.layoverRate", "Layover Rate")}>
            <span className="tabular-nums">{formatRate(policy.layoverRate, { currency, locale, unit: t("settlements.units.NIGHT") })}</span>
          </Descriptions.Item>
          <Descriptions.Item label={t("settlements.stopPayRate", "Stop Pay Rate")}>
            <span className="tabular-nums">{formatRate(policy.stopPayRate, { currency, locale, unit: t("settlements.units.STOP") })}</span>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {/* Version History Table */}
      <Card
        title={t("settlements.versionHistoryTitle", "Version History for this Policy Code")}
        variant="borderless"
        className="settlement-card"
      >
        <DriverPayPolicyVersionHistory
          policyCode={policy.policyCode}
          versions={relatedVersions}
          selectedVersionId={policy.id}
          onSelectVersion={(v) => navigate(`/settlements/policies/${v.id}`)}
          onCreateNewVersion={() => setIsVersionModalOpen(true)}
        />
      </Card>

      {latestVersion && (
        <DriverPayPolicyModal
          isSubmitting={isSubmitting}
          onClose={() => setIsVersionModalOpen(false)}
          onSubmit={handleNewVersionSubmit}
          open={isVersionModalOpen}
          previousPolicy={latestVersion}
        />
      )}
    </div>
  );
};

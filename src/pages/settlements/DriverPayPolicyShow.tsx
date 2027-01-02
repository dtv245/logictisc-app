/** Một phiên bản chính sách thù lao: các mức đang áp dụng và lịch sử phiên bản của cùng mã. */
import { CanAccess, useOne } from "@refinedev/core";
import { Alert, Button, Card, Descriptions, Skeleton, Typography } from "antd";
import { History, Plus } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";

import { DriverPayPolicyModal } from "@/components/settlements/DriverPayPolicyModal";
import { DriverPayPolicyVersionHistory } from "@/components/settlements/DriverPayPolicyVersionHistory";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusTag } from "@/components/ui/StatusTag";
import { routes } from "@/constants/routes";
import {
  useDriverPayPolicies,
  useDriverPayPolicy,
  useDriverPayPolicyMutations,
} from "@/hooks/settlements/driverPayPolicy.query";
import type { RelationRecord } from "@/types/crud/resourceForm.types";
import type { DriverPayPolicyRequest } from "@/types/drivers/driverPayPolicy.dto";
import { formatPayRate, formatRate } from "@/utils/drivers/driverPayPolicy";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { EMPTY_VALUE_PLACEHOLDER } from "@/utils/formatters/display";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { driverLabel } from "@/utils/forms/relationLabels";

const policyList = routes.resources.settlements.policies;

/** Backend chỉ trả về id của tài xế nên phải đọc thêm hồ sơ để hiện tên. */
const PolicyDriverName = ({ driverId }: { driverId: string }) => {
  const { t } = useTranslation();
  const { data } = useOne({ resource: "drivers", id: driverId });
  return <>{data?.data ? driverLabel(data.data as RelationRecord) : t("settlements.specificDriver")}</>;
};

export const DriverPayPolicyShow = () => {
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
    navigate(`${policyList}/${created.id}`);
    return true;
  };

  if (isPolicyLoading) return <Card><Skeleton active paragraph={{ rows: 8 }} /></Card>;
  if (isPolicyError && policyError?.statusCode === 403) return <ForbiddenState />;
  if (isPolicyError && policyError?.statusCode !== 404) {
    return (
      <QueryErrorState
        description={policyError?.message}
        onRetry={() => void refetchPolicy()}
        retrying={isPolicyLoading}
      />
    );
  }
  if (!policy) {
    return (
      <Alert
        action={<Button onClick={() => navigate(policyList)} size="small">{t("settlements.backToPolicies")}</Button>}
        message={t("settlements.policyNotFound")}
        showIcon
        type="error"
      />
    );
  }

  const { currency } = policy;
  const minutes = (value: number | null) =>
    value === null ? EMPTY_VALUE_PLACEHOLDER : `${value} ${t("settlements.units.MINUTE")}`;
  const rate = (value: number | null, unit: "HOUR" | "NIGHT" | "STOP") =>
    formatRate(value, { currency, locale, unit: t(`settlements.units.${unit}`) });
  const item = (key: string, children: ReactNode) => ({ children, key, label: t(`settlements.${key}`) });

  return (
    <div className="resource-list-page">
      <PageHeader
        breadcrumb={[
          t("navigation.zones.payroll"),
          <Link key="list" to={policyList}>{t("settlements.driverPayPoliciesTitle")}</Link>,
          policy.name,
        ]}
        onBack={() => navigate(policyList)}
        primary={
          isLatest ? (
            <CanAccess action="POLICY_NEW_VERSION" resource="driver-pay-policies">
              <Button icon={<Plus />} onClick={() => setIsVersionModalOpen(true)} type="primary">
                {t("settlements.newVersionAction")}
              </Button>
            </CanAccess>
          ) : latestVersion ? (
            <Button icon={<History />} onClick={() => navigate(`${policyList}/${latestVersion.id}`)}>
              {t("settlements.goToLatestVersion")}
            </Button>
          ) : null
        }
        summary={`v${policy.policyVersion}`}
        tag={isLatest
          ? <StatusTag label={t("settlements.latest")} tone="success" />
          : <StatusTag label={t("settlements.archived")} />}
        title={policy.name}
      />

      {!isLatest && latestVersion ? (
        <Alert
          description={t("settlements.historicalDetails")}
          message={t("settlements.historicalNotice")}
          showIcon
          type="warning"
        />
      ) : null}

      <Card title={t("settlements.policyDetails")}>
        <Descriptions
          column={{ md: 2, xl: 3, xs: 1 }}
          items={[
            item("policyCode", <Typography.Text copyable>{policy.policyCode}</Typography.Text>),
            item("scope", policy.driverId
              ? <PolicyDriverName driverId={policy.driverId} />
              : t("settlements.defaultAllDrivers")),
            item("status", policy.active
              ? <StatusTag label={t("settlements.active")} tone="success" />
              : <StatusTag label={t("settlements.inactive")} />),
            item("payMethod", t(`settlements.payMethods.${policy.payMethod}`)),
            item("primaryRate", <strong>{formatPayRate(policy, t, locale)}</strong>),
            item("currency", currency),
            item("effectiveFrom", formatDateOnly(policy.effectiveFrom, { locale })),
            item("effectiveTo", formatDateOnly(policy.effectiveTo, { fallback: t("settlements.indefinite"), locale })),
            item("detentionRate", rate(policy.detentionRate, "HOUR")),
            item("detentionFreeMinutes", minutes(policy.detentionFreeMinutes)),
            item("detentionBlockMinutes", minutes(policy.detentionBlockMinutes)),
            item("layoverRate", rate(policy.layoverRate, "NIGHT")),
            item("stopPayRate", rate(policy.stopPayRate, "STOP")),
          ]}
        />
      </Card>

      <Card className="table-card" title={t("settlements.versionHistoryTitle")}>
        <DriverPayPolicyVersionHistory
          onSelectVersion={({ id: versionId }) => navigate(`${policyList}/${versionId}`)}
          policyCode={policy.policyCode}
          selectedVersionId={policy.id}
          versions={relatedVersions}
        />
      </Card>

      {latestVersion ? (
        <DriverPayPolicyModal
          isSubmitting={isSubmitting}
          onClose={() => setIsVersionModalOpen(false)}
          onSubmit={handleNewVersionSubmit}
          open={isVersionModalOpen}
          previousPolicy={latestVersion}
        />
      ) : null}
    </div>
  );
};

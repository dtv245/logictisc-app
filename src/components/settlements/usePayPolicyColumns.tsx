/** Cột của bảng chính sách lương: mỗi dòng là bản mới nhất của một mã. */
import { CanAccess } from "@refinedev/core";
import { Button, Space } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { routes } from "@/constants/routes";
import type { DriverPayPolicyView } from "@/types/drivers/driverPayPolicy.dto";
import { formatPayRate } from "@/utils/drivers/driverPayPolicy";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

interface UsePayPolicyColumnsOptions {
  groupedPolicies: Map<string, DriverPayPolicyView[]>;
  onCreateVersion: (policy: DriverPayPolicyView) => void;
  onOpenHistory: (policyCode: string) => void;
}

export const usePayPolicyColumns = ({
  groupedPolicies,
  onCreateVersion,
  onOpenHistory,
}: UsePayPolicyColumnsOptions) => {
  const { i18n, t } = useTranslation();
  const locale = toIntlLocale(i18n.language);

  return useMemo<ColumnsType<DriverPayPolicyView>>(() => [
    {
      key: "name",
      render: (_, { id, name, policyCode }) => (
        <TwoLineCell
          main={<Link to={`${routes.resources.settlements.policies}/${id}`}>{name}</Link>}
          sub={policyCode}
        />
      ),
      title: t("settlements.policyName"),
      width: 260,
    },
    {
      key: "scope",
      render: (_, { driverId }) =>
        t(driverId ? "settlements.specificDriver" : "settlements.defaultAllDrivers"),
      title: t("settlements.scope"),
    },
    {
      key: "rate",
      render: (_, policy) => (
        <TwoLineCell
          main={formatPayRate(policy, t, locale)}
          sub={t(`settlements.payMethods.${policy.payMethod}`)}
        />
      ),
      title: t("settlements.rate"),
    },
    {
      key: "policyVersion",
      render: (_, { policyCode, policyVersion }) => {
        const total = groupedPolicies.get(policyCode)?.length ?? 1;
        return (
          <TwoLineCell
            main={`v${policyVersion}`}
            sub={total > 1 ? `${total} ${t("settlements.versionsCount")}` : null}
          />
        );
      },
      title: t("settlements.latestVersion"),
    },
    {
      key: "effectiveFrom",
      render: (_, { effectiveFrom }) => formatDateOnly(effectiveFrom, { locale }),
      title: t("settlements.effectiveFrom"),
    },
    {
      align: "left",
      // Trên điện thoại cột này rộng, đứng yên thì che mất tên chính sách.
      fixed: false,
      key: "actions",
      render: (_, policy) => (
        <Space size={4}>
          <Button onClick={() => onOpenHistory(policy.policyCode)} size="small" type="link">
            {t("settlements.historyAction")}
          </Button>
          <CanAccess action="POLICY_NEW_VERSION" resource="driver-pay-policies">
            <Button onClick={() => onCreateVersion(policy)} size="small" type="link">
              {t("settlements.newVersionAction")}
            </Button>
          </CanAccess>
        </Space>
      ),
      title: t("settlements.actions"),
      width: 240,
    },
  ], [groupedPolicies, locale, onCreateVersion, onOpenHistory, t]);
};

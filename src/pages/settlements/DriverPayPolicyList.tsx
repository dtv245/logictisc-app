/** Chính sách thù lao tài xế: mỗi mã một dòng, mở dòng để xem chi tiết và các phiên bản cũ. */
import { CanAccess } from "@refinedev/core";
import { Button, Modal } from "antd";
import { Plus } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { RefreshButton } from "@/components/crud/RefreshButton";
import { ResourceListToolbar } from "@/components/crud/ResourceListToolbar";
import { DriverPayPolicyModal } from "@/components/settlements/DriverPayPolicyModal";
import { DriverPayPolicyVersionHistory } from "@/components/settlements/DriverPayPolicyVersionHistory";
import { usePayPolicyColumns } from "@/components/settlements/usePayPolicyColumns";
import { BaseTable } from "@/components/ui/BaseTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { PageHeader } from "@/components/ui/PageHeader";
import { PAY_METHODS } from "@/constants/driverPayPolicy";
import { DEFAULT_LIST_PAGE_SIZE } from "@/constants/pagination";
import { routes } from "@/constants/routes";
import {
  useDriverPayPolicies,
  useDriverPayPolicyMutations,
} from "@/hooks/settlements/driverPayPolicy.query";
import type { ResourceFilterControl } from "@/lib/crud/resourceFilterControls";
import type { DriverPayPolicyRequest, DriverPayPolicyView } from "@/types/drivers/driverPayPolicy.dto";
import { normalizePage, normalizePageSize } from "@/utils/http/querySerializer";

const SCOPES = ["DEFAULT", "SPECIFIC"] as const;
const FILTERS = ["policySearch", "policyMethod", "policyScope"] as const;
const policyPath = (id: string) => `${routes.resources.settlements.policies}/${id}`;

/** Bộ lọc và trang đang xem nằm trên thanh địa chỉ. */
const usePolicyParams = () => {
  const [params, setParams] = useSearchParams();
  const setParam = useCallback((changes: Readonly<Record<string, string | undefined>>) => {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      Object.entries({ policyPage: undefined, ...changes }).forEach(([key, value]) => {
        if (value) next.set(key, value);
        else next.delete(key);
      });
      return next;
    }, { replace: true });
  }, [setParams]);
  return {
    filters: Object.fromEntries(FILTERS.map((key) => [key, params.get(key) ?? undefined])),
    page: normalizePage(Number(params.get("policyPage"))),
    pageSize: normalizePageSize(Number(params.get("policyPageSize") ?? DEFAULT_LIST_PAGE_SIZE)),
    setParam,
  };
};

export const DriverPayPolicyList = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { error, isFetching, isLoading, policies, refetch } = useDriverPayPolicies();
  const { createNewVersion, createPolicy, isSubmitting } = useDriverPayPolicyMutations();
  const { filters, page, pageSize, setParam } = usePolicyParams();
  const { policyMethod, policyScope, policySearch } = filters;

  // Đóng popup thì giữ nguyên `previousPolicy`, nếu không tiêu đề đổi ngay lúc popup đang mờ dần.
  const [policyForm, setPolicyForm] = useState<{
    open: boolean;
    previousPolicy?: DriverPayPolicyView;
  }>({ open: false });
  const [historyTargetCode, setHistoryTargetCode] = useState<string | null>(null);
  const openVersionForm = useCallback(
    (previousPolicy: DriverPayPolicyView) => setPolicyForm({ open: true, previousPolicy }),
    [],
  );

  const { groupedPolicies, latestPolicies } = useMemo(() => {
    const groups = new Map<string, DriverPayPolicyView[]>();
    policies.forEach((policy) => groups.set(policy.policyCode, [...(groups.get(policy.policyCode) ?? []), policy]));
    groups.forEach((versions) => versions.sort((left, right) => right.policyVersion - left.policyVersion));
    return { groupedPolicies: groups, latestPolicies: [...groups.values()].flatMap((versions) => versions.slice(0, 1)) };
  }, [policies]);

  const rows = useMemo(() => {
    const search = policySearch?.trim().toLowerCase() ?? "";
    return latestPolicies.filter(({ driverId, name, payMethod, policyCode }) =>
      (policyCode.toLowerCase().includes(search) || name.toLowerCase().includes(search))
      && (!policyMethod || payMethod === policyMethod)
      && (!policyScope || (policyScope === "DEFAULT") === (driverId === null)));
  }, [latestPolicies, policyMethod, policyScope, policySearch]);

  const controls: readonly ResourceFilterControl[] = [
    {
      field: "policySearch",
      kind: "search",
      labelKey: "settlements.searchPolicies",
      placeholderKey: "settlements.searchPolicies",
    },
    {
      field: "policyMethod",
      kind: "select",
      labelKey: "settlements.payMethod",
      optionLabels: "settlements.payMethods",
      options: PAY_METHODS,
    },
    {
      field: "policyScope",
      kind: "select",
      labelKey: "settlements.scope",
      optionNames: { DEFAULT: t("settlements.defaultOnly"), SPECIFIC: t("settlements.specificOnly") },
      options: SCOPES,
    },
  ];

  const closePolicyForm = () => setPolicyForm((current) => ({ ...current, open: false }));

  const handleSubmit = async (request: DriverPayPolicyRequest) => {
    const { previousPolicy } = policyForm;
    const saved = previousPolicy
      ? await createNewVersion(previousPolicy.id, request)
      : await createPolicy(request);
    if (!saved) return false;
    closePolicyForm();
    refetch();
    return true;
  };

  const columns = usePayPolicyColumns({
    groupedPolicies,
    onCreateVersion: openVersionForm,
    onOpenHistory: setHistoryTargetCode,
  });
  const isFiltered = Object.values(filters).some(Boolean);
  const resetFilters = () => setParam(Object.fromEntries(FILTERS.map((key) => [key, undefined])));

  return (
    <div className="resource-list-page">
      <PageHeader
        breadcrumb={[
          t("navigation.zones.payroll"),
          <Link key="list" to={routes.resources.settlements.list}>{t("navigation.items.settlements")}</Link>,
          t("settlements.driverPayPoliciesTitle"),
        ]}
        onBack={() => navigate(routes.resources.settlements.list)}
        primary={
          <CanAccess action="POLICY_CREATE" resource="driver-pay-policies">
            <Button icon={<Plus />} onClick={() => setPolicyForm({ open: true })} type="primary">
              {t("settlements.createPolicyBtn")}
            </Button>
          </CanAccess>
        }
        summary={t("settlements.policiesSubtitle")}
        title={t("settlements.driverPayPoliciesTitle")}
      />

      {error?.statusCode === 403 ? <ForbiddenState /> : (
        <div className="resource-list-card">
          <ResourceListToolbar
            controls={controls}
            embedded
            extra={<RefreshButton isFetching={isFetching} onClick={() => void refetch()} />}
            filterValues={filters}
            onFilterChange={(field, value) => setParam({ [field]: value })}
            onFilterReset={resetFilters}
            onFiltersApply={setParam}
            resource="driver-pay-policies"
          />
          <BaseTable<DriverPayPolicyView>
            columns={columns}
            emptyText={isFiltered ? undefined : <EmptyState description={t("settlements.noPoliciesFound")} />}
            fitToShell
            isFiltered={isFiltered}
            onResetFilters={resetFilters}
            onRowClick={({ id }) => navigate(policyPath(id))}
            queryResult={{ error, isFetching, refetch: () => void refetch() }}
            tableProps={{
              dataSource: rows,
              loading: isLoading,
              pagination: {
                current: page,
                onChange: (nextPage, nextSize) =>
                  setParam({ policyPage: String(nextSize === pageSize ? nextPage : 1), policyPageSize: String(nextSize) }),
                pageSize,
                total: rows.length,
              },
            }}
          />
        </div>
      )}

      <DriverPayPolicyModal
        isSubmitting={isSubmitting}
        onClose={closePolicyForm}
        onSubmit={handleSubmit}
        open={policyForm.open}
        previousPolicy={policyForm.previousPolicy}
      />

      <Modal
        destroyOnHidden
        footer={<Button onClick={() => setHistoryTargetCode(null)}>{t("settlements.closeBtn")}</Button>}
        onCancel={() => setHistoryTargetCode(null)}
        open={Boolean(historyTargetCode)}
        title={`${t("settlements.versionHistoryTitle")}: ${historyTargetCode ?? ""}`}
        width="min(960px, calc(100vw - 32px))"
      >
        {historyTargetCode ? (
          <DriverPayPolicyVersionHistory
            onCreateNewVersion={(latest) => {
              setHistoryTargetCode(null);
              openVersionForm(latest);
            }}
            onSelectVersion={({ id }) => navigate(policyPath(id))}
            policyCode={historyTargetCode}
            versions={groupedPolicies.get(historyTargetCode) ?? []}
          />
        ) : null}
      </Modal>
    </div>
  );
};

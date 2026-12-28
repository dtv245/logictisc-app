import React, { useCallback, useMemo, useState } from "react";
import { CanAccess } from "@refinedev/core";
import { Button, Card, Col, Input, Modal, Row, Select, Table, Typography } from "antd";
import { PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { FilterBar } from "@/components/crud/FilterBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import {
  useDriverPayPolicies,
  useDriverPayPolicyMutations,
} from "@/hooks/settlements/driverPayPolicy.query";
import { DriverPayPolicyModal } from "@/components/settlements/DriverPayPolicyModal";
import { DriverPayPolicyVersionHistory } from "@/components/settlements/DriverPayPolicyVersionHistory";
import { type DriverPayPolicyRequest, type DriverPayPolicyView } from "@/types/drivers/driverPayPolicy.dto";
import { PAY_METHODS } from "@/constants/driverPayPolicy";
import { useDebouncedSearch } from "@/hooks/ui/useDebouncedSearch";
import { createListPaginationConfig, DEFAULT_LIST_PAGE_SIZE } from "@/constants/pagination";
import { normalizePage, normalizePageSize } from "@/utils/http/querySerializer";
import { usePayPolicyColumns } from "@/components/settlements/usePayPolicyColumns";
import "./Settlements.scss";

const { Title, Text } = Typography;

export const DriverPayPolicyList: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { policies, isFetching, isError, error, refetch } = useDriverPayPolicies();
  const { createPolicy, createNewVersion, isSubmitting } =
    useDriverPayPolicyMutations();

  // Search & Filters
  const searchTerm = searchParams.get("policySearch") ?? "";
  const debouncedSearchTerm = useDebouncedSearch(searchTerm, 350);
  const methodFilter = searchParams.get("policyMethod") ?? "ALL";
  const scopeFilter = searchParams.get("policyScope") ?? "ALL";
  const current = normalizePage(Number(searchParams.get("policyPage")));
  const pageSize = normalizePageSize(Number(searchParams.get("policyPageSize") ?? DEFAULT_LIST_PAGE_SIZE));

  const updateUrl = useCallback((updates: Record<string, string | undefined>) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      for (const [key, value] of Object.entries(updates)) {
        if (value && value !== "ALL") next.set(key, value);
        else next.delete(key);
      }
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  // Đóng popup thì giữ nguyên `previousPolicy`, nếu không tiêu đề đổi ngay lúc popup đang mờ dần.
  const [policyForm, setPolicyForm] = useState<{
    open: boolean;
    previousPolicy?: DriverPayPolicyView;
  }>({ open: false });
  const [historyTargetCode, setHistoryTargetCode] = useState<string | null>(
    null
  );
  const openVersionForm = useCallback(
    (previousPolicy: DriverPayPolicyView) => setPolicyForm({ open: true, previousPolicy }),
    [],
  );

  // Group policies by policyCode to identify the latest version for each code
  const { groupedPolicies, latestPolicies } = useMemo(() => {
    const groups = new Map<string, DriverPayPolicyView[]>();

    for (const policy of policies) {
      const list = groups.get(policy.policyCode) || [];
      list.push(policy);
      groups.set(policy.policyCode, list);
    }

    // Sort each group descending by version
    const latestList: DriverPayPolicyView[] = [];
    for (const [, list] of groups.entries()) {
      list.sort((a, b) => b.policyVersion - a.policyVersion);
      if (list.length > 0) {
        latestList.push(list[0]);
      }
    }

    return { groupedPolicies: groups, latestPolicies: latestList };
  }, [policies]);

  // Filtered rows (showing latest versions on top-level table)
  const filteredData = useMemo(() => {
    return latestPolicies.filter((policy) => {
      const matchSearch =
        !debouncedSearchTerm ||
        policy.policyCode.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
        policy.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase());

      const matchMethod =
        methodFilter === "ALL" || policy.payMethod === methodFilter;

      const matchScope =
        scopeFilter === "ALL" ||
        (scopeFilter === "DEFAULT" && policy.driverId === null) ||
        (scopeFilter === "SPECIFIC" && policy.driverId !== null);

      return matchSearch && matchMethod && matchScope;
    });
  }, [latestPolicies, debouncedSearchTerm, methodFilter, scopeFilter]);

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

  return (
    <div className="settlements-container">
      <Card variant="borderless" className="settlement-card">
        <Row justify="space-between" align="middle" gutter={[16, 16]} className="policy-list__header">
          <Col xs={24} sm={16} className="policy-list__header-title">
            <Title level={4} style={{ margin: 0 }}>
              {t("settlements.driverPayPoliciesTitle", "Driver Pay Policies")}
            </Title>
            <Text type="secondary">
              {t(
                "settlements.policiesSubtitle",
                "Manage driver compensation rules with immutable version history and audit compliance."
              )}
            </Text>
          </Col>
          <Col xs={24} sm={8} className="policy-list__header-actions">
            <CanAccess resource="driver-pay-policies" action="POLICY_CREATE">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setPolicyForm({ open: true })}
              className="policy-list__create-btn"
            >
              {t("settlements.createPolicyBtn", "Create Pay Policy")}
            </Button>
            </CanAccess>
          </Col>
        </Row>

        {/* Filters */}
        <FilterBar
          hasActiveFilter={Boolean(searchTerm || methodFilter !== "ALL" || scopeFilter !== "ALL")}
          onReset={() => {
            updateUrl({ policySearch: undefined, policyMethod: undefined, policyScope: undefined, policyPage: "1" });
          }}
        >
          <Input
            allowClear
            onChange={(e) => updateUrl({ policySearch: e.target.value.trim() || undefined, policyPage: "1" })}
            placeholder={t("settlements.searchPolicies", "Search by code or name")}
            prefix={<SearchOutlined />}
            style={{ width: "100%" }}
            value={searchTerm}
          />
          <Select
            onChange={(value) => updateUrl({ policyMethod: value, policyPage: "1" })}
            options={[
              { value: "ALL", label: t("settlements.allMethods", "All Pay Methods") },
              ...PAY_METHODS.map((value) => ({ value, label: t(`settlements.payMethods.${value}`) })),
            ]}
            style={{ width: "100%" }}
            value={methodFilter}
          />
          <Select
            onChange={(value) => updateUrl({ policyScope: value, policyPage: "1" })}
            options={[
              { value: "ALL", label: t("settlements.allScopes", "All Scopes") },
              { value: "DEFAULT", label: t("settlements.defaultOnly", "Default Only (All Drivers)") },
              { value: "SPECIFIC", label: t("settlements.specificOnly", "Specific Driver Only") },
            ]}
            style={{ width: "100%" }}
            value={scopeFilter}
          />
        </FilterBar>

        <div className="settlement-table-wrapper">
          {isError ? (
            error?.statusCode === 403 ? (
              <ForbiddenState />
            ) : (
              <QueryErrorState
                description={error?.message}
                onRetry={() => void refetch()}
                retrying={isFetching}
              />
            )
          ) : (
            <Table<DriverPayPolicyView>
              rowKey="id"
              columns={columns}
              dataSource={filteredData}
              loading={isFetching}
              pagination={{
                current,
                pageSize,
                total: filteredData.length,
                ...createListPaginationConfig(t),
                onChange: (nextPage, nextPageSize) => {
                  updateUrl({
                    policyPage: String(nextPageSize === pageSize ? nextPage : 1),
                    policyPageSize: String(nextPageSize),
                  });
                },
              }}
              scroll={{ x: 1240 }}
              size="middle"
              locale={{ emptyText: <EmptyState description={t("settlements.noPoliciesFound", "No pay policies found")} /> }}
            />
          )}
        </div>
      </Card>

      <DriverPayPolicyModal
        isSubmitting={isSubmitting}
        onClose={closePolicyForm}
        onSubmit={handleSubmit}
        open={policyForm.open}
        previousPolicy={policyForm.previousPolicy}
      />

      {/* Modal: Version History */}
      <Modal
        title={
          <span>
            {t("settlements.versionHistoryTitle", "Version History")}:{" "}
            <Text code>{historyTargetCode}</Text>
          </span>
        }
        open={Boolean(historyTargetCode)}
        onCancel={() => setHistoryTargetCode(null)}
        footer={[
          <Button key="close" onClick={() => setHistoryTargetCode(null)}>
            {t("settlements.closeBtn", "Close")}
          </Button>,
        ]}
        width="min(950px, 95vw)"
        style={{ maxWidth: "calc(100vw - 32px)", top: 20 }}
        destroyOnClose
      >
        {historyTargetCode && (
          <DriverPayPolicyVersionHistory
            policyCode={historyTargetCode}
            versions={groupedPolicies.get(historyTargetCode) || []}
            onCreateNewVersion={(latest) => {
              setHistoryTargetCode(null);
              openVersionForm(latest);
            }}
            onSelectVersion={(version) => {
              setHistoryTargetCode(null);
              navigate(`/settlements/policies/${version.id}`);
            }}
          />
        )}
      </Modal>
    </div>
  );
};

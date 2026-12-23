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
import { DriverPayPolicyForm } from "@/components/settlements/DriverPayPolicyForm";
import { DriverPayPolicyVersionHistory } from "@/components/settlements/DriverPayPolicyVersionHistory";
import { type DriverPayPolicyRequest, type DriverPayPolicyView } from "@/types/drivers/driverPayPolicy.dto";
import { PAY_METHODS } from "@/constants/driverPayPolicy";
import { useDebouncedSearch } from "@/hooks/useDebouncedSearch";
import { createListPaginationConfig, DEFAULT_LIST_PAGE_SIZE } from "@/constants/pagination";
import { normalizePage, normalizePageSize } from "@/utils/querySerializer";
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

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [versionTargetPolicy, setVersionTargetPolicy] =
    useState<DriverPayPolicyView | null>(null);
  const [historyTargetCode, setHistoryTargetCode] = useState<string | null>(
    null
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

  const handleCreateSubmit = async (request: DriverPayPolicyRequest) => {
    const created = await createPolicy(request);
    if (created) {
      setIsCreateModalOpen(false);
      refetch();
    }
  };

  const handleNewVersionSubmit = async (request: DriverPayPolicyRequest) => {
    if (!versionTargetPolicy) return;
    const created = await createNewVersion(versionTargetPolicy.id, request);
    if (created) {
      setVersionTargetPolicy(null);
      refetch();
    }
  };

  const columns = usePayPolicyColumns({
    groupedPolicies,
    setHistoryTargetCode,
    setVersionTargetPolicy,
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
              onClick={() => setIsCreateModalOpen(true)}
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
              ...PAY_METHODS.map((m) => ({ value: m, label: m })),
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

      {/* Modal: Create Policy */}
      <Modal
        title={t("settlements.createPolicyTitle", "Create Driver Pay Policy")}
        open={isCreateModalOpen}
        onCancel={() => setIsCreateModalOpen(false)}
        footer={null}
        width="min(800px, 95vw)"
        style={{ maxWidth: "calc(100vw - 32px)", top: 20 }}
        destroyOnClose
      >
        <DriverPayPolicyForm
          mode="create"
          onSubmit={handleCreateSubmit}
          onCancel={() => setIsCreateModalOpen(false)}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* Modal: Create New Version */}
      <Modal
        title={t("settlements.newVersionTitle", "Create New Policy Version")}
        open={Boolean(versionTargetPolicy)}
        onCancel={() => setVersionTargetPolicy(null)}
        footer={null}
        width="min(800px, 95vw)"
        style={{ maxWidth: "calc(100vw - 32px)", top: 20 }}
        destroyOnClose
      >
        {versionTargetPolicy && (
          <DriverPayPolicyForm
            mode="new-version"
            previousPolicy={versionTargetPolicy}
            onSubmit={handleNewVersionSubmit}
            onCancel={() => setVersionTargetPolicy(null)}
            isLoading={isSubmitting}
          />
        )}
      </Modal>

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
              setVersionTargetPolicy(latest);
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

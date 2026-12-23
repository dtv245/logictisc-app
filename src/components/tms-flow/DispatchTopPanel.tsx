import { Button, Spin } from "antd";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { LoadCreateModal } from "@/components/loads/form/LoadCreateModal";
import { TmsContextBar } from "@/components/layout/TmsContextBar";
import type { TmsApproval, TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import type { TmsContextValue } from "@/hooks/tms-flow/useTmsContext";
import type { useTmsWorkspace } from "@/hooks/tms-flow/useTmsWorkspace";

interface DispatchTopPanelProps {
  approvals: TmsApproval[];
  approvalsOnly: boolean;
  contextTruck: TruckResponse | undefined;
  contextTruckCode: string | null;
  contextTruckId: string | undefined;
  enrichedSelectedDecision: TmsApproval | undefined;
  focusApprovals: TmsApproval[];
  renderTabs: ((approvalCount?: number) => ReactNode) | undefined;
  selectedLoad: TmsShipmentView | undefined;
  tms: TmsContextValue;
  workspace: ReturnType<typeof useTmsWorkspace>;
}

/** Tab, nút tạo lô, giờ cập nhật và thanh ngữ cảnh. */
export const DispatchTopPanel = ({
  approvals,
  approvalsOnly,
  contextTruck,
  contextTruckCode,
  contextTruckId,
  enrichedSelectedDecision,
  focusApprovals,
  renderTabs,
  selectedLoad,
  tms,
  workspace,
}: DispatchTopPanelProps) => {
  const { t } = useTranslation();

  return (
    <>
      <div className="tms-page__lead">
  {renderTabs?.(approvals.length)}
  <div className="tms-row">
    <LoadCreateModal
      onCreated={() => {
        void workspace.loads.refetch();
        void workspace.riskLoads?.refetch();
        void workspace.unassignedLoads?.refetch();
      }}
      trigger={(show) => (
        <Button
          className="tms-dispatch-create-btn"
          icon={<Plus size={15} aria-hidden="true" />}
          onClick={show}
          type="primary"
        >
          Tạo lô hàng
        </Button>
      )}
    />
  </div>
  {workspace.updatedAt ? (
    <span className="tms-refresh-state" role="status">
      {workspace.isRefreshing ? <Spin size="small" aria-hidden="true" /> : null}
      {t("tmsDispatch.refresh.updatedAt", {
        time: new Intl.DateTimeFormat("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        }).format(workspace.updatedAt),
      })}
    </span>
  ) : null}
</div>
      <TmsContextBar
        active={approvalsOnly ? "approvals" : "dispatch"}
        buildUrl={tms.buildUrl}
        hide={["dispatch", "approvals", "liveTracking"]}
        context={{
          ...tms,
          shipmentId: selectedLoad?.id ?? null,
          truckId: contextTruckId ?? null,
          decisionId: enrichedSelectedDecision?.suggestion.decisionId,
        }}
        hasApproval={
          approvalsOnly
            ? Boolean(enrichedSelectedDecision)
            : focusApprovals.length > 0
        }
        shipmentLabel={
          selectedLoad?.number != null
            ? `#${selectedLoad.number}`
            : null
        }
        testIdPrefix="dispatch-context"
        truckCode={contextTruckCode}
        truckLabel={contextTruck?.licensePlate ?? contextTruckCode}
      />
    </>
  );
};

/** Shortcuts to the dispatch queues and up to five shipments that need action now. */
import {
  ArrowRightOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";

import { StatusTag } from "@/components/ui/StatusTag";
import { routes } from "@/constants/routes";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import { riskMeta } from "@/utils/tms-flow/presentation";

export interface NotificationIssuesSidebarProps {
  atRiskCount: number;
  unassignedCount: number;
  aiSuggestedCount: number;
  urgentShipments: readonly TmsShipmentView[];
}

export function NotificationIssuesSidebar({
  atRiskCount,
  unassignedCount,
  aiSuggestedCount,
  urgentShipments,
}: NotificationIssuesSidebarProps) {
  const navigate = useNavigate();

  return (
    <aside
      className="notification-center__panel"
      aria-label="Lô hàng và tác vụ đang gặp vấn đề cần giải quyết"
    >
      <div>
        <h2 className="notification-card__title">
          Lô hàng & Vấn đề cần giải quyết ngay
        </h2>
      </div>

      <div className="notification-side-list">
        <button
          type="button"
          className="notification-side-list__item"
          onClick={() => navigate(`${routes.tmsFlow.dispatch}?filter=at-risk`)}
        >
          <div className="notification-side-list__head">
            <span>Lô hàng có rủi ro / quá hạn</span>
            <StatusTag
              label={`${atRiskCount} lô`}
              tone={atRiskCount > 0 ? "error" : "success"}
            />
          </div>
          <div className="notification-side-list__meta">
            <span>Màn Điều phối · Hàng đợi rủi ro</span>
            <ArrowRightOutlined />
          </div>
        </button>

        <button
          type="button"
          className="notification-side-list__item"
          onClick={() =>
            navigate(`${routes.tmsFlow.dispatch}?filter=unassigned`)
          }
        >
          <div className="notification-side-list__head">
            <span>Lô hàng chưa phân công xe</span>
            <StatusTag
              label={`${unassignedCount} lô`}
              tone={unassignedCount > 0 ? "warning" : "neutral"}
            />
          </div>
          <div className="notification-side-list__meta">
            <span>Màn Điều phối · Chưa phân công</span>
            <ArrowRightOutlined />
          </div>
        </button>

        <button
          type="button"
          className="notification-side-list__item"
          onClick={() => navigate(buildTmsUrl("approvals"))}
        >
          <div className="notification-side-list__head">
            <span>Đề xuất điều phối AI chờ duyệt</span>
            <StatusTag
              label={`${aiSuggestedCount} đề xuất`}
              tone={aiSuggestedCount > 0 ? "processing" : "neutral"}
            />
          </div>
          <div className="notification-side-list__meta">
            <span>Màn Duyệt điều phối AI</span>
            <ArrowRightOutlined />
          </div>
        </button>
      </div>

      {urgentShipments.length > 0 ? (
        <>
          <div style={{ marginTop: 4 }}>
            <p className="notification-center__eyebrow">
              LÔ HÀNG ĐANG GẶP VẤN ĐỀ ({urgentShipments.length})
            </p>
          </div>
          <div className="notification-side-list">
            {urgentShipments.map((shipment) => {
              const isRisk = shipment.risk !== "none";
              const filterParam = isRisk
                ? "filter=at-risk&"
                : !shipment.assignedTruckId
                  ? "filter=unassigned&"
                  : "";
              const targetUrl = `${routes.tmsFlow.dispatch}?${filterParam}shipment=${encodeURIComponent(shipment.id)}`;
              return (
                <button
                  key={shipment.id}
                  type="button"
                  className="notification-side-list__item"
                  onClick={() => navigate(targetUrl)}
                >
                  <div className="notification-side-list__head">
                    <span>
                      Lô #{shipment.number} · {shipment.originCity} →{" "}
                      {shipment.destinationCity}
                    </span>
                    <StatusTag
                      label={
                        isRisk
                          ? riskMeta[shipment.risk].label
                          : "Chưa phân công"
                      }
                      tone={
                        isRisk ? riskMeta[shipment.risk].tone : "warning"
                      }
                    />
                  </div>
                  <div className="notification-side-list__meta">
                    <span>{shipment.customerName}</span>
                    <span>Giải quyết ngay →</span>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      ) : null}
    </aside>
  );
}

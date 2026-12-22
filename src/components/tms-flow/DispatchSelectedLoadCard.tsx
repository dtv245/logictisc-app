import { Avatar, Button, Skeleton } from "antd";
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Truck,
} from "lucide-react";
import { useState, type FC } from "react";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import { LegendPin } from "@/components/map/MapLegendIcons";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import type { TmsApproval, TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import { formatTmsOverdueDuration } from "@/utils/tms-flow/overdue";
import {
  formatTmsDistance,
  formatTmsMoney,
  formatTmsRiskReason,
  formatTmsTimeAndDate,
  operationalStatusMeta,
  riskMeta,
} from "@/utils/tms-flow/presentation";

import "./DispatchSelectedLoadCard.scss";

export interface DispatchSelectedLoadCardProps {
  selectedLoad: TmsShipmentView | null | undefined;
  selectedTruck?: TruckResponse | null;
  selectedDecision?: TmsApproval | null;
  approvalsOnly?: boolean;
  loading?: boolean;
  onOpenShipment?: (shipmentId: string) => void;
  className?: string;
  /** Small grey note under "Tuyến đường" (e.g. the drawn route is a reference, not the driven path). */
  routeNote?: string | null;
}

function getDriverInitial(name?: string | null): string {
  if (!name || name.trim() === "" || name === "Chưa gán") return "?";
  const words = name.trim().split(/\s+/);
  const lastWord = words[words.length - 1];
  return (lastWord?.[0] || "?").toUpperCase();
}

function computeOverdueBadge(load: {
  requestedDeliveryDate?: string | null;
  deliveredAt?: string | null;
  cancelledAt?: string | null;
}): string | null {
  if (!load.requestedDeliveryDate || load.deliveredAt || load.cancelledAt) return null;
  const dueMs = Date.parse(load.requestedDeliveryDate);
  if (!Number.isFinite(dueMs)) return null;
  const nowMs = Date.now();
  if (nowMs > dueMs) {
    const diffMs = nowMs - dueMs;
    const { amount, unit } = formatTmsOverdueDuration(diffMs);
    return unit === "days" ? `Trễ ${amount} ngày` : `Trễ ${amount} giờ`;
  }
  return null;
}

export const DispatchSelectedLoadCard: FC<DispatchSelectedLoadCardProps> = ({
  selectedLoad,
  selectedTruck,
  selectedDecision,
  approvalsOnly = false,
  loading = false,
  onOpenShipment,
  className,
  routeNote,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { t } = useTranslation();

  if (loading) {
    return (
      <div className={`dispatch-selected-load ${className ?? ""}`} style={{ padding: 16 }}>
        <Skeleton active paragraph={{ rows: 4 }} />
      </div>
    );
  }

  if (!selectedLoad) {
    return (
      <div className={`dispatch-selected-load ${className ?? ""}`} style={{ padding: "16px 20px" }}>
        <p className="tms-empty" style={{ margin: 0 }} data-testid="selected-load-empty">
          {approvalsOnly && selectedDecision
            ? t("tmsDispatch.approval.decisionLoadUnavailable")
            : approvalsOnly
              ? "Chọn một đề xuất đang chờ duyệt."
              : "Chọn một lô hàng trong hàng đợi."}
        </p>
      </div>
    );
  }

  // Tên xe & Tài xế
  // Plate first, fleet code small beside it, as on the tab bar and the map tooltip.
  // On Duyệt AI selectedTruck is the suggested truck (DispatchPage passes it).
  const truckCode = approvalsOnly
    ? selectedTruck?.number ??
      selectedDecision?.suggestion.truckNumber ??
      selectedDecision?.truck?.number ??
      null
    : selectedLoad.assignedTruckNumber ?? selectedTruck?.number ?? null;
  const truckPlate =
    (approvalsOnly ? selectedTruck?.licensePlate ?? selectedDecision?.truck?.licensePlate : selectedTruck?.licensePlate) ??
    null;
  const truckValue = truckPlate ?? truckCode ?? "Chưa gán";
  const truckValueCode = truckPlate && truckCode && truckCode !== truckPlate ? truckCode : null;

  const driverName = approvalsOnly
    ? selectedDecision?.suggestion.driverName ??
      "Chưa gán"
    : selectedTruck?.mainDriverName ??
      "Chưa gán";

  // Rủi ro
  const hasRiskReasons = Boolean(selectedLoad.riskReasons && selectedLoad.riskReasons.length > 0);
  const hasRisk = hasRiskReasons || selectedLoad.risk !== "none";
  const overdueBadge = computeOverdueBadge(selectedLoad);

  const riskText = hasRiskReasons
    ? selectedLoad.riskReasons!.map(formatTmsRiskReason).join(" · ")
    : riskMeta[selectedLoad.risk]?.label || "";

  return (
    <article
      className={`dispatch-selected-load ${isCollapsed ? "is-collapsed" : ""} ${className ?? ""}`.trim()}
      aria-label={`Lô hàng #${selectedLoad.number}`}
    >
      {/* 1. Header */}
      <header className="dispatch-selected-load__header">
        <div className="dispatch-selected-load__title-row">
          <h3 className="dispatch-selected-load__id">#{selectedLoad.number}</h3>
          <span
            style={{
              position: "absolute",
              width: 1,
              height: 1,
              padding: 0,
              margin: -1,
              overflow: "hidden",
              clip: "rect(0, 0, 0, 0)",
              whiteSpace: "nowrap",
              border: 0,
            }}
          >
            {`#${selectedLoad.number} · ${selectedLoad.name}`}
          </span>
          <div className="dispatch-selected-load__tags">
            <StatusTag
              label={operationalStatusMeta[selectedLoad.status].label}
              tone={operationalStatusMeta[selectedLoad.status].tone}
            />
            {selectedLoad.risk !== "none" ? (
              <StatusTag
                label={riskMeta[selectedLoad.risk].label}
                tone={riskMeta[selectedLoad.risk].tone}
              />
            ) : null}
          </div>
          {isCollapsed ? (
            <span className="dispatch-selected-load__collapsed-lane">
              {selectedLoad.originCity || "—"} → {selectedLoad.destinationCity || "—"} ·{" "}
              {formatTmsDistance(selectedLoad.distance)}
            </span>
          ) : null}
        </div>

        <div className="dispatch-selected-load__actions">
          {onOpenShipment ? (
            <Button
              className="dispatch-selected-load__open-btn"
              icon={<ExternalLink aria-hidden="true" size={13} />}
              onClick={() => onOpenShipment(selectedLoad.id)}
              size="small"
              type="default"
            >
              Mở lô hàng
            </Button>
          ) : null}
          <Button
            aria-label={isCollapsed ? "Mở rộng chi tiết lô hàng" : "Thu gọn chi tiết lô hàng"}
            className="dispatch-selected-load__toggle-btn"
            icon={isCollapsed ? <ChevronUp aria-hidden="true" size={16} /> : <ChevronDown aria-hidden="true" size={16} />}
            onClick={() => setIsCollapsed((prev) => !prev)}
            size="small"
            title={isCollapsed ? "Mở rộng" : "Thu gọn"}
            type="text"
          />
        </div>
      </header>

      {/* 2. Customer line */}
      {!isCollapsed ? (
        <div className="dispatch-selected-load__customer">
          Khách hàng: <strong>{selectedLoad.customerName || "—"}</strong>
        </div>
      ) : null}

      {/* 3. Body (cuộn nội bộ, max ~40% map height) */}
      {!isCollapsed ? (
        <div className="dispatch-selected-load__body">
          {/* Cảnh báo rủi ro (alert màu đỏ nhạt ngay dưới header) */}
          {hasRisk ? (
            <div
              className="dispatch-selected-load__risk-alert"
              data-testid="selected-load-risk-reasons"
              role="alert"
            >
              <AlertTriangle aria-hidden="true" className="dispatch-selected-load__risk-icon" size={15} />
              <div className="dispatch-selected-load__risk-text">
                <strong>Rủi ro:</strong> {riskText}
                {overdueBadge ? ` · ${overdueBadge}` : ""}
              </div>
            </div>
          ) : null}

          {/* Grid 3 cột */}
          <div className="dispatch-selected-load__grid">
            {/* Cột 1: Tuyến đường & Quãng đường & Cước */}
            <div className="dispatch-selected-load__col dispatch-selected-load__col--route">
              <div className="dispatch-selected-load__field">
                <span className="dispatch-selected-load__label">Tuyến đường</span>
                <div className="dispatch-selected-load__lane">
                  <span className="dispatch-selected-load__stop">
                    <LegendPin label="A" size={16} type="origin" />
                    <span className="dispatch-selected-load__stop-name">{selectedLoad.originCity || "—"}</span>
                  </span>
                  <span aria-hidden="true" className="dispatch-selected-load__lane-connector">
                    <span className="dispatch-selected-load__lane-line" />
                    <ArrowRight className="dispatch-selected-load__lane-arrow" size={13} />
                  </span>
                  <span className="dispatch-selected-load__stop">
                    <LegendPin label="B" size={16} type="destination" />
                    <span className="dispatch-selected-load__stop-name">{selectedLoad.destinationCity || "—"}</span>
                  </span>
                </div>
                {routeNote ? (
                  <span
                    className="dispatch-selected-load__route-note"
                    data-testid="selected-load-route-note"
                    style={{ color: "var(--color-text-tertiary, #8c8c8c)", fontSize: 12 }}
                  >
                    {routeNote}
                  </span>
                ) : null}
              </div>

              <div className="dispatch-selected-load__sub-row">
                <div className="dispatch-selected-load__field">
                  <span className="dispatch-selected-load__label">Quãng đường</span>
                  <span className="dispatch-selected-load__value dispatch-selected-load__value--highlight">
                    {formatTmsDistance(selectedLoad.distance)}
                  </span>
                </div>
                <div className="dispatch-selected-load__field">
                  <span className="dispatch-selected-load__label">Cước vận chuyển</span>
                  <span className="dispatch-selected-load__value">
                    {formatTmsMoney(selectedLoad.deliveryCostAmount, selectedLoad.deliveryCostCurrency)}
                  </span>
                </div>
              </div>
            </div>

            {/* Cột 2: Mốc thời gian */}
            <div className="dispatch-selected-load__col dispatch-selected-load__col--time">
              <div className="dispatch-selected-load__field">
                <span className="dispatch-selected-load__label">Lấy hàng yêu cầu</span>
                <span className="dispatch-selected-load__value">
                  {formatTmsTimeAndDate(selectedLoad.requestedPickupDate)}
                </span>
              </div>

              <div className="dispatch-selected-load__field">
                <div className="dispatch-selected-load__label-row">
                  <span className="dispatch-selected-load__label">Giao dự kiến</span>
                  {overdueBadge ? (
                    <span className="dispatch-selected-load__overdue-pill">{overdueBadge}</span>
                  ) : null}
                </div>
                <span
                  className={`dispatch-selected-load__value ${
                    overdueBadge ? "dispatch-selected-load__value--overdue" : ""
                  }`}
                >
                  {formatTmsTimeAndDate(selectedLoad.requestedDeliveryDate)}
                </span>
              </div>
            </div>

            {/* Cột 3: Nguồn lực (Xe & Tài xế) */}
            <div className="dispatch-selected-load__col dispatch-selected-load__col--resources">
              <div className="dispatch-selected-load__field">
                <span className="dispatch-selected-load__label">
                  {approvalsOnly ? "Xe đề xuất" : "Xe vận chuyển"}
                </span>
                <div className="dispatch-selected-load__resource-item">
                  <span className="dispatch-selected-load__resource-icon">
                    <Truck aria-hidden="true" size={14} />
                  </span>
                  <span className="dispatch-selected-load__value">
                    {truckValue}
                    {truckValueCode ? (
                      <small
                        className="dispatch-selected-load__truck-code"
                        style={{ marginLeft: 6, color: "var(--color-text-tertiary, #8c8c8c)", fontWeight: 500 }}
                      >
                        {truckValueCode}
                      </small>
                    ) : null}
                  </span>
                </div>
              </div>

              <div className="dispatch-selected-load__field">
                <span className="dispatch-selected-load__label">
                  {approvalsOnly ? "Tài xế đề xuất" : "Tài xế phụ trách"}
                </span>
                <div className="dispatch-selected-load__resource-item">
                  <Avatar
                    className="dispatch-selected-load__driver-avatar"
                    size={20}
                    style={{
                      backgroundColor: driverName && driverName !== "Chưa gán" ? "#0284c7" : "#94a3b8",
                      fontSize: 10,
                      fontWeight: 700,
                    }}
                  >
                    {getDriverInitial(driverName)}
                  </Avatar>
                  <span className="dispatch-selected-load__value">
                    {driverName}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </article>
  );
};

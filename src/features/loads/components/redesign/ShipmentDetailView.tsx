import React from "react";
import "./ShipmentDetail.scss";
import type { Load } from "@/types/loads/load.types";
import { ShipmentHeroCard } from "@/features/loads/components/redesign/ShipmentHeroCard";
import { ShipmentLoadPlanCard } from "@/features/loads/components/redesign/ShipmentLoadPlanCard";
import { ShipmentDocumentsCard } from "@/features/loads/components/redesign/ShipmentDocumentsCard";
import { ShipmentAgentCard } from "@/features/loads/components/redesign/ShipmentAgentCard";
import { ShipmentTimelineCard } from "@/features/loads/components/redesign/ShipmentTimelineCard";

export interface ShipmentDetailViewProps {
  load: Load;
}

export const ShipmentDetailView: React.FC<ShipmentDetailViewProps> = ({ load }) => {
  const loadId = load?.id ? String(load.id) : "";

  return (
    <div className="shipment-detail-container" data-testid="load-overview-panel">
      {/* Main Two-Column Layout */}
      <div className="shipment-layout">
        {/* Left Column (~65%) */}
        <div className="shipment-layout__main">
          {/* Hero Card with SVG Truck & Progress Track */}
          <ShipmentHeroCard load={load} />

          {/* Subgrid: Load Plan & Documents */}
          <div className="shipment-subgrid">
            <ShipmentLoadPlanCard load={load} />
            <ShipmentDocumentsCard load={load} />
          </div>
        </div>

        {/* Right Column (~35%) */}
        <div className="shipment-layout__side">
          {/* AI Route Agent / Dispatch Card */}
          <ShipmentAgentCard loadId={loadId} />

          {/* Shipment Timeline Card */}
          <ShipmentTimelineCard loadId={loadId} />
        </div>
      </div>
    </div>
  );
};

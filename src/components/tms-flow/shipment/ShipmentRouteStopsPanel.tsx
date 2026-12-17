/** Pickup (A) and delivery (B) addresses, appointment times and the load note. */
import { FileText } from "lucide-react";

import { LegendPin } from "@/components/map/MapLegendIcons";
import { FlowPanel } from "@/components/tms-flow/FlowPanel";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import { formatTmsDateTime } from "@/utils/tms-flow/presentation";

export interface ShipmentRouteStopsPanelProps {
  load: TmsShipmentView;
}

export function ShipmentRouteStopsPanel({ load }: ShipmentRouteStopsPanelProps) {
  return (
    <FlowPanel title="Lộ trình và địa chỉ">
      <div className="tms-route-stops">
        <div className="tms-route-stop">
          <div className="tms-route-stop__rail" aria-hidden="true">
            <LegendPin label="A" type="origin" size={22} />
            <span className="tms-route-stop__connector" />
          </div>
          <div className="tms-route-stop__body">
            <span className="tms-route-stop__kicker">Điểm lấy hàng</span>
            <strong className="tms-route-stop__city">{load.originCity}</strong>
            <p className="tms-route-stop__address">
              {load.originAddress || load.originCity}
            </p>
            {load.requestedPickupDate ? (
              <span className="tms-route-stop__time">
                Hẹn lấy: {formatTmsDateTime(load.requestedPickupDate)}
              </span>
            ) : null}
          </div>
        </div>

        <div className="tms-route-stop">
          <div className="tms-route-stop__rail" aria-hidden="true">
            <LegendPin label="B" type="destination" size={22} />
          </div>
          <div className="tms-route-stop__body">
            <span className="tms-route-stop__kicker">Điểm giao hàng</span>
            <strong className="tms-route-stop__city">{load.destinationCity}</strong>
            <p className="tms-route-stop__address">
              {load.destinationAddress || load.destinationCity}
            </p>
            {load.requestedDeliveryDate ? (
              <span className="tms-route-stop__time">
                Hẹn giao: {formatTmsDateTime(load.requestedDeliveryDate)}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {load.notes ? (
        <div className="tms-shipment-note">
          <FileText size={14} aria-hidden="true" />
          <div>
            <span className="tms-shipment-note__label">Ghi chú vận đơn</span>
            <p className="tms-shipment-note__text">{load.notes}</p>
          </div>
        </div>
      ) : null}
    </FlowPanel>
  );
}

/** Recorded dispatch, pickup, delivery and cancellation times. */

import { FlowPanel } from "@/components/tms-flow/FlowPanel";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import { formatTmsDateTime } from "@/utils/tms-flow/presentation";

export interface ShipmentMilestonesPanelProps {
  load: TmsShipmentView;
}

export function ShipmentMilestonesPanel({ load }: ShipmentMilestonesPanelProps) {
  const milestones = [
    load.dispatchedAt ? { label: "Đã điều phối", time: formatTmsDateTime(load.dispatchedAt) } : null,
    load.pickedUpAt ? { label: "Đã lấy hàng", time: formatTmsDateTime(load.pickedUpAt) } : null,
    load.deliveredAt ? { label: "Đã giao hàng", time: formatTmsDateTime(load.deliveredAt) } : null,
    load.cancelledAt ? { label: "Đã hủy", time: formatTmsDateTime(load.cancelledAt) } : null,
  ].filter((item): item is { label: string; time: string } => Boolean(item));

  return (
    <FlowPanel title="Mốc thời gian thực tế">
      {milestones.length > 0 ? (
        <dl className="tms-info-rows">
          {milestones.map((item) => (
            <div className="tms-info-rows__item" key={item.label}>
              <dt><span>{item.label}</span></dt>
              <dd className="tms-tabular">{item.time}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="tms-empty">Chưa có mốc vận hành nào được ghi nhận.</p>
      )}
    </FlowPanel>
  );
}

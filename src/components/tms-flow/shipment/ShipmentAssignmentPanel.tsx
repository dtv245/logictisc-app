/** Assigned truck, driver, vehicle type and truck status of a shipment. */
import { Button } from "antd";
import { Truck as TruckIcon, User } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { StatusTag } from "@/components/StatusTag";
import { FlowPanel } from "@/components/tms-flow/FlowPanel";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";

const TRUCK_TYPE_LABELS: Record<string, string> = {
  SEMI_TRUCK: "Xe đầu kéo",
  DRY_VAN: "Xe thùng kín",
  REEFER: "Xe đông lạnh",
  FLATBED: "Xe sàn phẳng",
  BOX_TRUCK: "Xe tải thùng",
  TANKER: "Xe bồn",
  DUMP_TRUCK: "Xe ben",
  VAN: "Xe tải nhẹ",
};

const TRUCK_STATUS_META: Record<
  string,
  { label: string; tone: "success" | "processing" | "warning" | "error" | "neutral" }
> = {
  in_use: { label: "Đang vận hành", tone: "processing" },
  active: { label: "Đang vận hành", tone: "processing" },
  available: { label: "Sẵn sàng", tone: "success" },
  maintenance: { label: "Đang bảo dưỡng", tone: "warning" },
  out_of_service: { label: "Ngừng hoạt động", tone: "error" },
};

function formatTruckType(rawType?: string | null): string {
  if (!rawType) return "—";
  const key = rawType.trim().toUpperCase();
  if (key in TRUCK_TYPE_LABELS) return TRUCK_TYPE_LABELS[key];
  return rawType.replace(/_/g, " ");
}

function resolveTruckStatus(rawStatus?: string | null) {
  const key = (rawStatus ?? "").trim().toLowerCase();
  return TRUCK_STATUS_META[key] ?? {
    label: rawStatus ? rawStatus.replace(/_/g, " ") : "Không xác định",
    tone: "neutral" as const,
  };
}

export interface ShipmentAssignmentPanelProps {
  load: TmsShipmentView;
  assignedTruck: TruckResponse | undefined;
}

export function ShipmentAssignmentPanel({ load, assignedTruck }: ShipmentAssignmentPanelProps) {
  const navigate = useNavigate();
  const truckStatus = assignedTruck ? resolveTruckStatus(assignedTruck.status) : null;

  return (
    <FlowPanel
      action={
        assignedTruck ? (
          <Button
            onClick={() => navigate(`/trucks/show/${assignedTruck.id}`)}
            size="small"
          >
            Chi tiết xe
          </Button>
        ) : null
      }
      title="Phương tiện và phân công"
    >
      <dl className="tms-info-rows">
        <div className="tms-info-rows__item">
          <dt>
            <TruckIcon size={14} aria-hidden="true" />
            <span>Biển số / Mã xe</span>
          </dt>
          <dd>
            {assignedTruck?.licensePlate ??
              load.assignedTruckNumber ??
              assignedTruck?.number ??
              "Chưa phân công"}
          </dd>
        </div>
        <div className="tms-info-rows__item">
          <dt>
            <User size={14} aria-hidden="true" />
            <span>Tài xế phụ trách</span>
          </dt>
          <dd>{assignedTruck?.mainDriverName ?? "Chưa phân công"}</dd>
        </div>
        {assignedTruck ? (
          <div className="tms-info-rows__item">
            <dt><span>Loại phương tiện</span></dt>
            <dd>{formatTruckType(assignedTruck.type)}</dd>
          </div>
        ) : null}
        {assignedTruck && truckStatus ? (
          <div className="tms-info-rows__item">
            <dt><span>Trạng thái xe</span></dt>
            <dd>
              <StatusTag label={truckStatus.label} tone={truckStatus.tone} />
            </dd>
          </div>
        ) : null}
      </dl>
    </FlowPanel>
  );
}

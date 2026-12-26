import { StatusTag } from "@/components/ui/StatusTag";
import { statusTone } from "@/utils/statusTone";
import { getVehicleStatusMeta } from "@/utils/vehicle";

interface VehicleStatusProps {
  status: string;
}

export const VehicleStatus = ({ status }: VehicleStatusProps) => (
  <StatusTag label={getVehicleStatusMeta(status).label} tone={statusTone(status, "trucks")} />
);

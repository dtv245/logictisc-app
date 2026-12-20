/**
 * Thẻ "Đội xe" trên Dashboard (thay bản đồ nhỏ): 4 con số theo trạng thái đội xe.
 * Bấm vào một số → tab Theo dõi xe của /tms/dispatch với bộ lọc tương ứng.
 */
import { Alert, Button, Card, Col, Row, Skeleton, Statistic } from "antd";
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";

import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { buildTrucksWithLoads, countFleetStatus, type FleetFilter } from "@/utils/tms-flow/fleetStatus";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";

export interface FleetStatusCardProps {
  trucks: readonly TruckResponse[];
  shipments: readonly TmsShipmentView[];
  isLoading: boolean;
  error?: string;
  onRetry: () => void;
}

const FLEET_STATS: ReadonlyArray<{ filter: FleetFilter; label: string }> = [
  { filter: "all", label: "Có vị trí" },
  { filter: "moving", label: "Đang chạy" },
  { filter: "risk", label: "Có rủi ro" },
  { filter: "available", label: "Sẵn sàng" },
];

export const FleetStatusCard = ({ trucks, shipments, isLoading, error, onRetry }: FleetStatusCardProps) => {
  const navigate = useNavigate();
  const counts = useMemo(() => countFleetStatus(buildTrucksWithLoads(trucks, shipments)), [trucks, shipments]);

  return (
    <Card title="Đội xe" data-testid="fleet-status-card">
      {isLoading ? (
        <Skeleton active paragraph={{ rows: 2 }} />
      ) : error ? (
        <Alert
          type="error"
          showIcon
          message={error}
          action={<Button size="small" onClick={onRetry}>Thử lại</Button>}
        />
      ) : (
        <Row gutter={[12, 12]}>
          {FLEET_STATS.map(({ filter: f, label }) => (
            <Col key={f} xs={12} md={6}>
              <Button
                block
                type="text"
                style={{ height: "auto", padding: 8, textAlign: "left" }}
                data-testid={`fleet-status-${f}`}
                onClick={() => navigate(buildTmsUrl("liveTracking") + (f === "all" ? "" : "&vehicleFilter=" + f))}
              >
                <Statistic title={label} value={counts[f]} />
              </Button>
            </Col>
          ))}
        </Row>
      )}
    </Card>
  );
};

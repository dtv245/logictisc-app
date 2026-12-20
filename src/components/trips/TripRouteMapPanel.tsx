/** Bản đồ tuyến nhỏ trong tab "Lộ trình & Điểm dừng" của chi tiết chuyến. */
import { Alert, Empty, Skeleton } from "antd";

import { TmsFlowMap } from "@/components/tms-flow/TmsFlowMap";
import { useTripRoute } from "@/hooks/trips/useTripRoute";

export const TripRouteMapPanel = ({ tripId }: { tripId: string }) => {
  const r = useTripRoute(tripId);
  if (r.stopsLoading) return <Skeleton active />;
  if (r.stopsError) return <Alert type="warning" showIcon message="Không tải được điểm dừng của chuyến" />;
  if (!r.routeSource) return <Empty description="Chuyến chưa có đủ 2 điểm dừng có tọa độ" />;
  return (
    <TmsFlowMap
      title="Tuyến đường"
      subtitle={`${r.routeSource.origin.label} → ${r.routeSource.destination.label}`}
      selectedLoad={r.routeSource.load}
      routeCoordinates={r.mapCoordinates}
      distanceMeters={r.distanceMeters}
      durationSeconds={r.durationSeconds}
      isFallbackStraightLine={r.isReferenceLine}
      isRouteLoading={r.isRouteLoading}
      isRouteError={r.isRouteError}
    />
  );
};

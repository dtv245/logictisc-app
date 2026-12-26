import { Alert, Button } from "antd";
import {
  ArrowRight,
  Crosshair,
  MapPin,
  Navigation as NavIcon,
  Truck as TruckIcon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Dispatch, SetStateAction } from "react";

import { FlowPanel } from "@/components/ui/FlowPanel";
import { StatusTag } from "@/components/ui/StatusTag";
import { loadShowPath } from "@/constants/routes";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import {
  formatTmsDateTime,
  operationalStatusMeta,
} from "@/utils/tms-flow/presentation";
import { equipmentLabel, truckStatusLabel } from "@/utils/tms-flow/truckLabels";
import type { NetworkRouteLine } from "@/types/dashboard/network-map.types";
import type { TmsContextValue } from "@/hooks/tms-flow/useTmsContext";
import type { useTmsWorkspace } from "@/hooks/tms-flow/useTmsWorkspace";

interface LiveTrackingDetailPanelProps {
  distanceRemainingKm: number | null;
  invalidTruck: boolean;
  isEnRoute: boolean;
  routeLines: NetworkRouteLine[];
  selectedLoad: TmsShipmentView | undefined;
  selectedTruck: TruckResponse | undefined;
  setViewMode: Dispatch<SetStateAction<"route" | "truck">>;
  tms: TmsContextValue;
  viewMode: "route" | "truck";
  workspace: ReturnType<typeof useTmsWorkspace>;
}

/** Chi tiết xe đang chọn và lô đang chạy. */
export const LiveTrackingDetailPanel = ({
  distanceRemainingKm,
  invalidTruck,
  isEnRoute,
  routeLines,
  selectedLoad,
  selectedTruck,
  setViewMode,
  tms,
  viewMode,
  workspace,
}: LiveTrackingDetailPanelProps) => {
  const navigate = useNavigate();

  return (
    <FlowPanel title="Chi tiết xe đang chọn" testId="live-tracking-details">
    {invalidTruck ? (
      <div className="tms-stack">
        <Alert
          message="Xe không tồn tại hoặc bạn không có quyền xem."
          showIcon
          type="warning"
        />
        <Button onClick={() => navigate(tms.buildUrl("dispatch"))}>
          Về điều phối
        </Button>
      </div>
    ) : selectedTruck ? (
      <div className="tms-stack">
        <div className="tms-live-detail__heading">
          <span className="tms-live-vehicle__icon"><TruckIcon size={19} aria-hidden="true" /></span>
          <div>
            <h2>{selectedTruck.number}</h2>
            <p>{equipmentLabel(selectedTruck.type)}{selectedTruck.make || selectedTruck.model ? ` · ${[selectedTruck.make, selectedTruck.model].filter(Boolean).join(" ")}` : ""}</p>
          </div>
        </div>
        <dl className="tms-detail-list">
          <div><dt>Trạng thái xe</dt><dd>{truckStatusLabel(selectedTruck.status)}</dd></div>
          <div><dt>Tài xế</dt><dd>{selectedTruck.mainDriverName ?? "Chưa có dữ liệu"}</dd></div>
          <div>
            <dt>Vị trí ghi nhận</dt>
            <dd className="tms-live-detail__coordinates">
              <MapPin size={13} aria-hidden="true" />
              {selectedTruck.currentLocationLatitude?.toFixed(5)}, {selectedTruck.currentLocationLongitude?.toFixed(5)}
            </dd>
          </div>
          <div><dt>Biển số</dt><dd>{selectedTruck.licensePlate ?? "Chưa có dữ liệu"}</dd></div>
        </dl>
        {selectedLoad ? (
          <div className="tms-live-detail__load">
            <div className="tms-row">
              <strong>Lô hàng #{selectedLoad.number}</strong>
              <StatusTag label={operationalStatusMeta[selectedLoad.status].label} tone={operationalStatusMeta[selectedLoad.status].tone} />
            </div>
            <p>{selectedLoad.customerName}</p>
            <div className="tms-live-detail__route">
              <span>{selectedLoad.originCity}</span><ArrowRight size={14} aria-hidden="true" /><span>{selectedLoad.destinationCity}</span>
            </div>
            <p>Giờ giao yêu cầu: {formatTmsDateTime(selectedLoad.requestedDeliveryDate)}</p>
            {isEnRoute ? (
              <div style={{ margin: "8px 0", padding: "8px 12px", background: "var(--color-info-bg)", border: "1px solid var(--color-info-border)", borderRadius: 6 }}>
                <div style={{ fontWeight: 600, color: "var(--color-info-text)", fontSize: 13 }}>
                  🚛 Đang vận chuyển tới: {selectedLoad.destinationCity || selectedLoad.destinationAddress}
                </div>
                <div style={{ fontSize: 12, color: "var(--color-info-text)", marginTop: 2 }}>
                  {distanceRemainingKm != null ? `Cách điểm giao hàng ~${distanceRemainingKm.toLocaleString("vi-VN")} km` : "Đang trên lộ trình giao hàng"}
                </div>
              </div>
            ) : null}
            <div className="tms-row" style={{ marginTop: 8, marginBottom: 8, gap: 8 }}>
              <Button
                type={viewMode === "truck" ? "primary" : "default"}
                size="small"
                icon={<Crosshair size={13} aria-hidden="true" />}
                onClick={() => setViewMode("truck")}
              >
                Vị trí xe
              </Button>
              <Button
                type={viewMode === "route" ? "primary" : "default"}
                size="small"
                icon={<NavIcon size={13} aria-hidden="true" />}
                onClick={() => setViewMode("route")}
              >
                Toàn tuyến
              </Button>
            </div>
            <Button block onClick={() => navigate(loadShowPath(selectedLoad.id, "dispatch"))}>
              Mở chi tiết lô hàng
            </Button>
          </div>
        ) : (
          <p className="tms-empty">
            {workspace.loads.isLoading
              ? "Đang tải thông tin lô hàng…"
              : workspace.loads.error
              ? "Chưa tải được thông tin lô hàng. Hãy thử lại để kiểm tra chuyến đang chạy."
              : "Chưa có lô hàng đang hoạt động được liên kết với xe này."}
          </p>
        )}
        <p className="tms-live-detail__note">
          {routeLines.length > 0
            ? "Đường xanh là tuyến tham khảo giữa điểm lấy và giao đã lưu; vị trí xe hiển thị riêng theo tọa độ gần nhất."
            : "Tốc độ, ETA trực tiếp, nhiên liệu và nhiệt độ chưa có trong dữ liệu xe hiện tại."}
        </p>
      </div>
    ) : (
      <p className="tms-empty">Chọn xe có tọa độ trong danh sách để xem thông tin.</p>
    )}
    </FlowPanel>
  );
};

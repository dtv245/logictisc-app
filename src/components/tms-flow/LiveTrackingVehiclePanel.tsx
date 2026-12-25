import { Alert, Button, Input, Spin } from "antd";
import { Search } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";

import { FlowPanel } from "@/components/ui/FlowPanel";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import type { FleetFilter } from "@/utils/tms-flow/fleetStatus";
import { describeTmsError } from "@/utils/tms-flow/presentation";
import { LiveVehicleItem } from "@/components/tms-flow/LiveVehicleItem";
import type { TruckWithLoad } from "@/utils/tms-flow/fleetStatus";
import type { useTmsWorkspace } from "@/hooks/tms-flow/useTmsWorkspace";

interface LiveTrackingVehiclePanelProps {
  counts: Record<FleetFilter, number>;
  filter: FleetFilter;
  filteredVehicles: TruckWithLoad[];
  handleSelectTruck: (id: string) => void;
  locatedTrucks: TruckResponse[];
  query: string;
  selectedTruck: TruckResponse | undefined;
  setFilter: (v: FleetFilter) => void;
  setQuery: Dispatch<SetStateAction<string>>;
  workspace: ReturnType<typeof useTmsWorkspace>;
}

/** Danh sách xe có vị trí, kèm tìm kiếm và bộ lọc. */
export const LiveTrackingVehiclePanel = ({
  counts,
  filter,
  filteredVehicles,
  handleSelectTruck,
  locatedTrucks,
  query,
  selectedTruck,
  setFilter,
  setQuery,
  workspace,
}: LiveTrackingVehiclePanelProps) => (
  <div className="tms-live-tracking__left">
    {workspace.loads.error ? (
      <Alert
        action={
          <Button onClick={() => void workspace.loads.refetch()} size="small">
            Thử lại
          </Button>
        }
        description={describeTmsError(workspace.loads.error)}
        message="Không tải được thông tin lô hàng"
        showIcon
        type="warning"
      />
    ) : null}
    {workspace.trucksError ? (
      <Alert
        action={<Button onClick={() => void workspace.trucks.refetch()} size="small">Thử lại</Button>}
        description={describeTmsError(workspace.trucksError)}
        message="Không tải được vị trí xe"
        showIcon
        type="warning"
      />
    ) : null}
    <FlowPanel
  subtitle={`${filteredVehicles.length} xe trong danh sách`}
  title="Xe có vị trí"
  testId="live-tracking-list"
>
  <div className="tms-queue-panel">
    <Input
      allowClear
      className="tms-queue-search"
      onChange={(event) => setQuery(event.target.value)}
      placeholder="Tìm xe, tài xế hoặc lô hàng"
      prefix={<Search size={15} aria-hidden="true" />}
      value={query}
    />
    <div className="tms-filters tms-live-tracking__filters" role="group" aria-label="Lọc xe">
      {([
        ["all", "Tất cả", counts.all],
        ["moving", "Đang vận hành", counts.moving],
        ["risk", "Có rủi ro", counts.risk],
        ["available", "Sẵn sàng", counts.available],
      ] as const).map(([value, label, count]) => (
        <button
          aria-pressed={filter === value}
          className={`tms-filter-chip${filter === value ? " is-active" : ""}`}
          key={value}
          onClick={() => setFilter(value)}
          type="button"
        >
          <span>{label}</span>
          {" "}
          <span className="tms-filter-chip__count">{count}</span>
        </button>
      ))}
    </div>
  </div>
  <div className="tms-live-tracking__vehicles">
    {workspace.trucks.isLoading ? (
      <div className="tms-empty" role="status" aria-live="polite">
        <Spin size="small" aria-hidden="true" /> Đang tải vị trí xe…
      </div>
    ) : null}
    {filteredVehicles.map(({ truck, load }) => (
      <LiveVehicleItem
        isSelected={selectedTruck?.id === truck.id}
        key={truck.id}
        load={load}
        onSelect={handleSelectTruck}
        truck={truck}
      />
    ))}
    {!workspace.trucks.isLoading && filteredVehicles.length === 0 ? (
      <p className="tms-empty">
        {locatedTrucks.length === 0
          ? "Chưa có xe nào có tọa độ vị trí. Bản đồ sẽ hiển thị xe khi dữ liệu vị trí được ghi nhận."
          : "Không có xe phù hợp với bộ lọc hoặc từ khóa tìm kiếm."}
      </p>
    ) : null}
  </div>
</FlowPanel>
  </div>
);

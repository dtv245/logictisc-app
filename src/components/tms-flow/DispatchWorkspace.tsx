/**
 * Khung chung của ba tab Điều phối: hai cột bên và một bản đồ ở giữa.
 * Bản đồ nằm ở đây nên chuyển tab chỉ đổi phần vẽ lên trên, không dựng lại bản đồ.
 */
import { useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { MapContext } from "@/components/map/MapContext";
import { MapShell } from "@/components/map/MapShell";
import { useWorkspace, WorkspaceContext, type MapSlot } from "@/components/tms-flow/WorkspaceContext";
import type { DispatchTab } from "@/hooks/tms-flow/useDispatchTab";
import { useWorkspacePanels } from "@/hooks/tms-flow/useWorkspacePanels";

import "./DispatchWorkspace.scss";

const SlotAnchor = ({ onChange }: { onChange: (slot: MapSlot | null) => void }) => {
  const map = useContext(MapContext);
  const [element, setElement] = useState<HTMLElement | null>(null);
  useEffect(() => {
    onChange(element && { element, map });
    return () => onChange(null);
  }, [element, map, onChange]);
  return <div ref={setElement} />;
};

/** Phần một tab vẽ lên bản đồ chung: tuyến, dấu xe, nút phóng to, chú thích. */
export const WorkspaceMap = ({ children }: { children: ReactNode }) => {
  const { slot } = useWorkspace();
  return slot
    ? createPortal(<MapContext.Provider value={slot.map}>{children}</MapContext.Provider>, slot.element)
    : null;
};

interface DispatchWorkspaceProps {
  children: ReactNode;
  /** Địa chỉ trang đã chỉ đích danh một đơn hoặc một xe. */
  hasSelection: boolean;
  setUpdatedAt: (at: number | undefined) => void;
  tab: DispatchTab;
}

export const DispatchWorkspace = ({ children, hasSelection, setUpdatedAt, tab }: DispatchWorkspaceProps) => {
  const panels = useWorkspacePanels(tab, hasSelection);
  const [slot, setSlot] = useState<MapSlot | null>(null);
  const workspace = useMemo(() => ({ panels, setUpdatedAt, slot }), [panels, setUpdatedAt, slot]);
  const isTracking = tab === "tracking";

  return (
    <WorkspaceContext.Provider value={workspace}>
      <div
        className={isTracking ? "dispatch-workspace dispatch-workspace--tracking" : "dispatch-workspace"}
        data-testid={isTracking ? "tracking-board" : "dispatch-board"}
      >
        {children}
        <div className="dispatch-workspace__map">
          <MapShell testId={isTracking ? "live-tracking-map" : "dispatch-map"}>
            <SlotAnchor onChange={setSlot} />
          </MapShell>
        </div>
      </div>
    </WorkspaceContext.Provider>
  );
};

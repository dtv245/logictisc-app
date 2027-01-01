import type { Map as MapboxMap } from "mapbox-gl";
import { createContext, useContext, useEffect } from "react";

import type { useWorkspacePanels } from "@/hooks/tms-flow/useWorkspacePanels";

/** Chỗ tab đang mở vẽ lên bản đồ chung; `map` trống khi kiểm thử không dựng Mapbox. */
export interface MapSlot {
  element: HTMLElement;
  map: MapboxMap | null;
}

interface Workspace {
  panels: ReturnType<typeof useWorkspacePanels>;
  setUpdatedAt: (at: number | undefined) => void;
  /** Trống khi bản đồ chưa tải xong hoặc không hiện được. */
  slot: MapSlot | null;
}

export const WorkspaceContext = createContext<Workspace | null>(null);

export const useWorkspace = (): Workspace => {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error("useWorkspace must be used inside DispatchWorkspace.");
  return workspace;
};

/** Giờ tải số liệu của tab đang mở, hiện trên thanh đầu trang. */
export const useWorkspaceUpdatedAt = (at: number | undefined) => {
  const { setUpdatedAt } = useWorkspace();
  useEffect(() => {
    setUpdatedAt(at || undefined);
    return () => setUpdatedAt(undefined);
  }, [at, setUpdatedAt]);
};

/** Khung nhìn của bản đồ và ba nút phóng to, thu nhỏ, về khung nhìn đầy đủ. */
import { useCallback, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { useMap } from "@/components/map/MapContext";
import { MapZoomControls } from "@/components/map/MapZoomControls";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import { planFocusCamera, type MapPadding } from "@/utils/tms-flow/focusCamera";

const MOVE_MS = 800;

interface MapViewProps {
  /** Khung nhìn chỉ đổi khi khóa này đổi, để dữ liệu tải lại không kéo bản đồ khỏi chỗ đang xem. */
  focusKey: string;
  /** Bản đồ nhỏ chỉ để nhìn thì không cần nút. */
  hasButtons?: boolean;
  padding: MapPadding;
  points: readonly MapboxLngLat[];
}

export const MapView = ({ focusKey, hasButtons = true, padding, points }: MapViewProps) => {
  const { t } = useTranslation();
  const map = useMap();
  const targetRef = useRef({ padding, points });
  useEffect(() => {
    targetRef.current = { padding, points };
  });

  const focus = useCallback(() => {
    const target = targetRef.current;
    const plan = planFocusCamera(target.points);
    if (!plan) return;
    const options = { duration: MOVE_MS, padding: target.padding, retainPadding: false };
    try {
      if (plan.kind === "fly") map.flyTo({ ...options, center: plan.center, zoom: plan.zoom });
      else map.fitBounds(plan.bounds, { ...options, maxZoom: plan.maxZoom });
    } catch {
      // Đổi xe đúng lúc bản đồ mất WebGL.
    }
  }, [map]);

  useEffect(() => {
    // Bản đồ vừa gắn vào trang thì chưa biết cỡ của mình cho tới khung hình sau.
    const frame = window.requestAnimationFrame(focus);
    return () => window.cancelAnimationFrame(frame);
  }, [focus, focusKey]);

  if (!hasButtons) return null;
  return (
    <MapZoomControls
      handleRecenter={focus}
      handleZoomIn={() => map.zoomIn()}
      handleZoomOut={() => map.zoomOut()}
      recenterLabel={t("fleetMap.map.recenter")}
      zoomInLabel={t("fleetMap.map.zoomIn")}
      zoomOutLabel={t("fleetMap.map.zoomOut")}
    />
  );
};

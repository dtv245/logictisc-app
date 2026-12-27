/** Khung nhìn của bản đồ và ba nút phóng to, thu nhỏ, về khung nhìn đầy đủ. */
import { AimOutlined, MinusOutlined, PlusOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { useMap } from "@/components/map/MapContext";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import { planFocusCamera, type MapPadding } from "@/utils/tms-flow/focusCamera";

const MOVE_MS = 800;

const MapButton = ({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) => (
  <Button aria-label={label} icon={icon} onClick={onClick} title={label} />
);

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
    <div className="map-buttons">
      <MapButton icon={<PlusOutlined />} label={t("fleetMap.map.zoomIn")} onClick={() => map.zoomIn()} />
      <MapButton icon={<MinusOutlined />} label={t("fleetMap.map.zoomOut")} onClick={() => map.zoomOut()} />
      <MapButton icon={<AimOutlined />} label={t("fleetMap.map.recenter")} onClick={focus} />
    </div>
  );
};

/** Ba nút của mọi bản đồ: phóng to, thu nhỏ, về khung nhìn đầy đủ. */
import { Button } from "antd";
import { LocateFixed, Minus, Plus } from "lucide-react";
import type { ReactNode } from "react";

interface MapZoomControlsProps {
  handleRecenter: () => void;
  handleZoomIn: () => void;
  handleZoomOut: () => void;
  recenterLabel: string;
  zoomInLabel: string;
  zoomOutLabel: string;
}

interface MapButtonProps {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  testId: string;
}

const MapButton = ({ icon, label, onClick, testId }: MapButtonProps) => (
  <Button aria-label={label} data-testid={testId} icon={icon} onClick={onClick} title={label} type="text" />
);

export const MapZoomControls = ({
  handleRecenter,
  handleZoomIn,
  handleZoomOut,
  recenterLabel,
  zoomInLabel,
  zoomOutLabel,
}: MapZoomControlsProps) => (
  <div className="map-buttons">
    <MapButton icon={<Plus />} label={zoomInLabel} onClick={handleZoomIn} testId="mapbox-zoom-in-btn" />
    <MapButton icon={<Minus />} label={zoomOutLabel} onClick={handleZoomOut} testId="mapbox-zoom-out-btn" />
    <MapButton icon={<LocateFixed />} label={recenterLabel} onClick={handleRecenter} testId="mapbox-recenter-btn" />
  </div>
);

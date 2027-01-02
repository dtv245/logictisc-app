/** Bản đồ nhỏ của kho bãi: mỗi nơi một số, trùng với số trong danh sách. */
import { Empty } from "antd";
import { useTranslation } from "react-i18next";

import { MapMarker } from "@/components/map/MapMarker";
import { MapShell } from "@/components/map/MapShell";
import { MapView } from "@/components/map/MapView";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import type { Terminal } from "@/types/terminals/terminal.types";
import { hasCoordinates } from "@/utils/terminals/terminalDisplay";
import type { MapPadding } from "@/utils/tms-flow/focusCamera";

const PADDING: MapPadding = { bottom: 56, left: 56, right: 72, top: 48 };

interface TerminalsMapProps {
  /** Chiều cao nhỏ nhất; thẻ cao hơn thì bản đồ cao theo. */
  height: number;
  onSelect?: (id: string) => void;
  selectedId?: string;
  terminals: readonly Terminal[];
}

export const TerminalsMap = ({ height, onSelect, selectedId, terminals }: TerminalsMapProps) => {
  const { t } = useTranslation();
  const located = terminals.flatMap((terminal, index) =>
    hasCoordinates(terminal)
      ? [{ number: index + 1, point: [terminal.longitude, terminal.latitude] as MapboxLngLat, terminal }]
      : []);

  if (located.length === 0) {
    return <Empty description={t("terminals.map.empty")} image={Empty.PRESENTED_IMAGE_SIMPLE} style={{ marginBlock: 48 }} />;
  }

  // Nơi ở nửa phải bản đồ thì ghi tên sang trái để không bị mép bản đồ cắt.
  const longitudes = located.map(({ point: [longitude] }) => longitude);
  const middle = (Math.min(...longitudes) + Math.max(...longitudes)) / 2;
  return (
    <div className="terminals-map" style={{ minHeight: height }}>
      <MapShell testId="terminals-map">
        {located.map(({ number, point, terminal }) => {
          const isActive = terminal.id === selectedId;
          const badge = (
            <>
              <span className={isActive ? "place-number place-number--active" : "place-number"}>{number}</span>
              <span className="fleet-marker__label">{terminal.name}</span>
            </>
          );
          return (
            <MapMarker
              className={point[0] > middle ? "fleet-marker fleet-marker--flip" : "fleet-marker"}
              key={terminal.id}
              label={terminal.name}
              position={point}
            >
              {onSelect ? (
                <button aria-pressed={isActive} className="fleet-marker__button" onClick={() => onSelect(terminal.id)} type="button">
                  {badge}
                </button>
              ) : badge}
            </MapMarker>
          );
        })}
        <MapView
          focusKey={located.map(({ terminal }) => terminal.id).join("|")}
          padding={PADDING}
          points={located.map(({ point }) => point)}
        />
      </MapShell>
    </div>
  );
};

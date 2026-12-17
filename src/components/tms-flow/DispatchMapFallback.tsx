import { useTranslation } from "react-i18next";

import type { DispatchLoadStopSource } from "@/utils/tms-flow/mapbox";
import { extractLoadStopInfo } from "@/utils/tms-flow/mapbox";

/** Text route (A → B) shown when the map cannot render. */
export function DispatchMapFallback({ load }: { load?: DispatchLoadStopSource | null }) {
  const { t } = useTranslation();
  const stopInfo = extractLoadStopInfo(load);
  if (!stopInfo) return null;

  return (
    <div className="map-shell__fallback-route" data-testid="tms-map-text-route">
      <strong>▲ A: {stopInfo.pickup.label} → ◆ B: {stopInfo.delivery.label}</strong>
      <p><b>A · {t("tmsDispatch.map.origin")}:</b> {stopInfo.pickup.address}</p>
      <p><b>B · {t("tmsDispatch.map.destination")}:</b> {stopInfo.delivery.address}</p>
    </div>
  );
}

import mapboxgl from "mapbox-gl";
import { useEffect, type MutableRefObject } from "react";

import type { DispatchMapVehicleStatus } from "@/types/tms-flow/mapbox.types";
import { escapeHtml } from "@/utils/tms-flow/dispatchMapFeatures";
import {
  VEHICLES_CLUSTER_SOURCE_ID,
  VEHICLES_CLUSTER_CIRCLE_LAYER_ID,
  VEHICLES_UNCLUSTERED_LAYER_ID,
  prefersReducedMotion,
} from "@/lib/mapbox/dispatchMapStyle";

interface UseVehicleClusterEventsOptions {
  driverLabel: string;
  licensePlateLabel: string;
  mapReady: boolean;
  mapRef: MutableRefObject<mapboxgl.Map | null>;
  statusLabel: string;
  statusTextMap: Record<DispatchMapVehicleStatus, string>;
}

/** Bấm cụm xe để phóng to, bấm xe để mở thông tin. */
export const useVehicleClusterEvents = ({
  driverLabel,
  licensePlateLabel,
  mapReady,
  mapRef,
  statusLabel,
  statusTextMap,
}: UseVehicleClusterEventsOptions) => {
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const handleClusterClick = (event: mapboxgl.MapMouseEvent) => {
      const feature = map.queryRenderedFeatures(event.point, {
        layers: [VEHICLES_CLUSTER_CIRCLE_LAYER_ID],
      })[0];
      const clusterId = Number(feature?.properties?.cluster_id);
      const geometry = feature?.geometry;
      const source = map.getSource(VEHICLES_CLUSTER_SOURCE_ID) as mapboxgl.GeoJSONSource | undefined;
      if (!source || !Number.isFinite(clusterId) || geometry?.type !== "Point") return;

      source.getClusterExpansionZoom(clusterId, (error, zoom) => {
        if (error || typeof zoom !== "number" || !Number.isFinite(zoom)) return;
        map.easeTo({
          center: geometry.coordinates as [number, number],
          zoom,
          duration: prefersReducedMotion() ? 0 : 350,
        });
      });
    };

    const handleVehiclePointClick = (event: mapboxgl.MapMouseEvent) => {
      const feature = map.queryRenderedFeatures(event.point, {
        layers: [VEHICLES_UNCLUSTERED_LAYER_ID],
      })[0];
      if (feature?.geometry.type !== "Point") return;
      const properties = feature.properties ?? {};
      const plate = String(properties.licensePlate ?? "");
      const driver = String(properties.driverName ?? "");
      const status = statusTextMap[String(properties.displayStatus) as DispatchMapVehicleStatus] ?? statusTextMap.unknown;
      const content = `
        <div style="font-size:13px;line-height:1.5;color:#0f172a;min-width:180px;">
          <strong>${escapeHtml(licensePlateLabel)}:</strong> ${escapeHtml(plate)}
          ${driver ? `<div><strong>${escapeHtml(driverLabel)}:</strong> ${escapeHtml(driver)}</div>` : ""}
          <div><strong>${escapeHtml(statusLabel)}:</strong> ${escapeHtml(status)}</div>
        </div>
      `;
      new mapboxgl.Popup({ closeButton: true, offset: 12 })
        .setLngLat(feature.geometry.coordinates as [number, number])
        .setHTML(content)
        .addTo(map);
    };

    const setPointer = () => { map.getCanvas().style.cursor = "pointer"; };
    const clearPointer = () => { map.getCanvas().style.cursor = ""; };
    map.on("click", VEHICLES_CLUSTER_CIRCLE_LAYER_ID, handleClusterClick);
    map.on("click", VEHICLES_UNCLUSTERED_LAYER_ID, handleVehiclePointClick);
    map.on("mouseenter", VEHICLES_CLUSTER_CIRCLE_LAYER_ID, setPointer);
    map.on("mouseleave", VEHICLES_CLUSTER_CIRCLE_LAYER_ID, clearPointer);
    map.on("mouseenter", VEHICLES_UNCLUSTERED_LAYER_ID, setPointer);
    map.on("mouseleave", VEHICLES_UNCLUSTERED_LAYER_ID, clearPointer);
    return () => {
      map.off("click", VEHICLES_CLUSTER_CIRCLE_LAYER_ID, handleClusterClick);
      map.off("click", VEHICLES_UNCLUSTERED_LAYER_ID, handleVehiclePointClick);
      map.off("mouseenter", VEHICLES_CLUSTER_CIRCLE_LAYER_ID, setPointer);
      map.off("mouseleave", VEHICLES_CLUSTER_CIRCLE_LAYER_ID, clearPointer);
      map.off("mouseenter", VEHICLES_UNCLUSTERED_LAYER_ID, setPointer);
      map.off("mouseleave", VEHICLES_UNCLUSTERED_LAYER_ID, clearPointer);
    };
  }, [driverLabel, licensePlateLabel, mapReady, mapRef, statusLabel, statusTextMap]);
};

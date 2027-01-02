/** Một dấu trên bản đồ Mapbox, nội dung là phần tử React nên theo được giao diện sáng, tối của app. */
import mapboxgl from "mapbox-gl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { useMap } from "@/components/map/MapContext";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";

interface MapMarkerProps {
  /** Phần của dấu nằm đúng tọa độ; ghim nhọn đầu thì neo ở đáy. */
  anchor?: "bottom" | "center";
  children: ReactNode;
  className?: string;
  label: string;
  position: MapboxLngLat;
}

const createElement = (label: string): HTMLDivElement => {
  const element = document.createElement("div");
  // Mapbox tự gắn vai trò ảnh và nhãn tiếng Anh nếu để trống.
  element.setAttribute("role", "group");
  element.setAttribute("aria-label", label);
  return element;
};

export const MapMarker = ({
  anchor = "center",
  children,
  className = "",
  label,
  position: [longitude, latitude],
}: MapMarkerProps) => {
  const map = useMap();
  const [element] = useState(() => createElement(label));
  const markerRef = useRef<mapboxgl.Marker | null>(null);

  useEffect(() => {
    const marker = new mapboxgl.Marker({ anchor, element });
    markerRef.current = marker;
    return () => {
      markerRef.current = null;
      marker.remove();
    };
  }, [anchor, element, map]);

  useEffect(() => {
    markerRef.current?.setLngLat([longitude, latitude]).addTo(map);
  }, [latitude, longitude, map]);

  useEffect(() => {
    element.setAttribute("aria-label", label);
    const names = className.split(" ").filter(Boolean);
    element.classList.add(...names);
    return () => element.classList.remove(...names);
  }, [className, element, label]);

  return createPortal(children, element);
};

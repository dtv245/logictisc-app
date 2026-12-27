import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";

const WAIT_MS = 8000;
const FRESH_MS = 30_000;

/** Vị trí của điện thoại; `null` khi người dùng không cho phép hoặc máy không bắt được. */
export const readDevicePosition = (): Promise<MapboxLngLat | null> =>
  new Promise((resolve) => {
    if (!("geolocation" in navigator)) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve([coords.longitude, coords.latitude]),
      () => resolve(null),
      { enableHighAccuracy: true, maximumAge: FRESH_MS, timeout: WAIT_MS },
    );
  });

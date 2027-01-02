/** Endpoint lập kế hoạch chuyến và theo dõi Load (backend logictics_api, 2026-12-20). */
const id = encodeURIComponent;

export const TRIP_PLANNING_ENDPOINTS = {
  attachLoad: (tripId: string) => `/api/trips/${id(tripId)}/loads`,
  detachLoad: (tripId: string, loadId: string) => `/api/trips/${id(tripId)}/loads/${id(loadId)}`,
  reorderStops: (tripId: string) => `/api/trips/${id(tripId)}/stops/order`,
  /** Chỉ tính thử thứ tự khác, không ghi gì vào chuyến. */
  routePreview: (tripId: string) => `/api/trips/${id(tripId)}/route-preview`,
  tripEta: (tripId: string) => `/api/trips/${id(tripId)}/eta`,
} as const;

export const LOAD_TRACKING_ENDPOINTS = {
  eta: (loadId: string) => `/api/loads/${id(loadId)}/eta`,
  exceptions: (loadId: string) => `/api/loads/${id(loadId)}/exceptions`,
  resolveException: (loadId: string, exceptionId: string) =>
    `/api/loads/${id(loadId)}/exceptions/${id(exceptionId)}/resolve`,
} as const;

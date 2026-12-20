export interface NetworkVehiclePoint {
  id: string;
  plate: string;
  latitude: number;
  longitude: number;
  status: "moving" | "idle" | "delayed";
  avatarUrl?: string;
  loadReference?: string;
  delayMinutes?: number;
  roadLabel?: string;
}

export interface NetworkRouteLine {
  id: string;
  coordinates: [number, number][];
  isProposed?: boolean;
  isHighlighted?: boolean;
  status?: "normal" | "delayed";
}

export interface NetworkMapMarker {
  id: string;
  latitude: number;
  longitude: number;
  label: string;
  kind: "origin" | "destination" | "truck";
}

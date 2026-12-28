/** Ảnh biên bản vừa chụp, giữ ở trang cha để đi từ màn điểm dừng sang màn biên bản không mất. */
import { useCallback, useState } from "react";

import { readDevicePosition } from "@/lib/devicePosition";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";

export interface ProofPhoto {
  file: File;
  position: MapboxLngLat | null;
  stopId: string;
  takenAt: string;
}

export const useProofPhoto = () => {
  const [photo, setPhoto] = useState<ProofPhoto | null>(null);
  const takePhoto = useCallback((stopId: string, file: File) => {
    const taken: ProofPhoto = { file, position: null, stopId, takenAt: new Date().toISOString() };
    setPhoto(taken);
    void readDevicePosition().then((position) => {
      // Đã chụp lại trong lúc chờ định vị thì bỏ kết quả cũ.
      setPhoto((current) => (current === taken ? { ...taken, position } : current));
    });
  }, []);
  return { photo, takePhoto };
};

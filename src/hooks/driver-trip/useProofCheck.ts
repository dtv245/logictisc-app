import { useQuery } from "@tanstack/react-query";
import { useContext } from "react";

import { DriverTripSourceContext } from "@/hooks/driver-trip/driverTripSource";
import type { ProofPhoto } from "@/hooks/driver-trip/useProofPhoto";

/** Máy đọc thử ảnh biên bản ngay khi còn ở điểm giao, để kịp chụp lại. */
export const useProofCheck = (token: string, photo: ProofPhoto | null) => {
  const source = useContext(DriverTripSourceContext);
  return useQuery({
    enabled: source !== null && photo !== null,
    networkMode: "always",
    queryFn: async () => (source && photo ? source.checkProof(token, photo.stopId, photo.file) : null),
    queryKey: ["driver-trip-proof", token, photo?.stopId, photo?.takenAt],
    retry: false,
    staleTime: Infinity,
  });
};

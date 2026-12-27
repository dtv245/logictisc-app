/** Nơi trang tài xế lấy và gửi dữ liệu. Backend chưa có API nên mặc định là `null`, trang sẽ báo chưa kết nối. */
import { createContext } from "react";

import type { DriverAction, DriverTrip, ProofCheck } from "@/types/driver-trip/driverTrip.types";

export interface DriverTripSource {
  checkProof: (token: string, stopId: string, photo: File) => Promise<ProofCheck>;
  /** Link sai hoặc đã hết hạn thì ném lỗi 4xx. */
  load: (token: string) => Promise<DriverTrip>;
  send: (token: string, action: DriverAction) => Promise<void>;
}

export const DriverTripSourceContext = createContext<DriverTripSource | null>(null);

/**
 * `/tms/shipments/:shipmentId` — link cũ (thông báo, bookmark) của màn chi tiết lô hàng TMS.
 * Màn đó đã gộp vào hồ sơ Load; route này chỉ chuyển sang `/loads/show/:id?tab=dispatch`.
 */
import { Navigate, useParams } from "react-router-dom";

import { loadShowPath, routes } from "@/constants/routes";

export function ShipmentRedirectPage() {
  const { shipmentId } = useParams<{ shipmentId: string }>();
  const target = shipmentId ? loadShowPath(shipmentId, "dispatch") : routes.tmsFlow.dispatch;
  return <Navigate replace to={target} />;
}

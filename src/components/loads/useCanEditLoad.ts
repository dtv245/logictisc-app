/** Được sửa đơn: lệnh sửa đã mở và người dùng có quyền. */
import { useCan } from "@refinedev/core";

import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";

export const useCanEditLoad = () => {
  const { data: access } = useCan({ action: "edit", resource: "loads" });
  return getResourceCapabilities("loads").edit && access?.can === true;
};

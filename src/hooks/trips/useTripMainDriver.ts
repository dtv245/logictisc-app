/** Tài xế chính của chuyến và số điện thoại. Không có quyền xem tài xế thì bỏ trống số. */
import { useCan, useOne } from "@refinedev/core";

import type { ApiError } from "@/types/api.types";
import type { DriverDirectoryItem } from "@/types/drivers/driver-profile.types";
import type { TripDriverAssignment } from "@/types/trips/trips.types";

export function useTripMainDriver(assignments: readonly TripDriverAssignment[]) {
  const canOpen = useCan({ action: "show", resource: "drivers" }).data?.can === true;
  const active = assignments.filter((assignment) => assignment.isActive);
  const main = active.find((assignment) => assignment.assignmentType === "PRIMARY") ?? active[0];
  const query = useOne<DriverDirectoryItem, ApiError>({
    errorNotification: false,
    id: main?.driverId ?? "",
    queryOptions: { enabled: canOpen && Boolean(main), retry: false },
    resource: "drivers",
  });

  return {
    canOpen,
    main,
    others: active.filter((assignment) => assignment !== main),
    phone: query.data?.data.phoneNumber ?? undefined,
  };
}

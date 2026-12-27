/** Người đang dùng được xem và sửa phần nào trong hồ sơ tài xế. */
import { useCan } from "@refinedev/core";

import { DRIVER_RECORD_SECTIONS, SENSITIVE_SECTIONS, type DriverSectionKey } from "@/constants/driverRecords";

const useAllowed = (action: string) => useCan({ action, resource: "drivers" }).data?.can === true;

export const useDriverAccess = () => {
  const canEdit = useAllowed("edit");
  const canViewHr = useAllowed("DRIVER_PAYROLL_PROFILE_VIEW");
  const canViewSensitive = useAllowed("DRIVER_FULL_PROFILE_VIEW");

  return {
    canEdit,
    /** Hợp đồng, bảo hiểm, người phụ thuộc, tài khoản nhận lương. */
    canEditSection: (section: DriverSectionKey) => (DRIVER_RECORD_SECTIONS[section].isHr ? canViewHr : canEdit),
    canViewAttendance: useAllowed("ATTENDANCE_VIEW"),
    canViewHr,
    canViewSensitive: (section: DriverSectionKey) => canViewSensitive && SENSITIVE_SECTIONS.includes(section),
  };
};

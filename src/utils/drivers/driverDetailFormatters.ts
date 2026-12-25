import type {
  DriverComplianceStatusView,
  DriverExpiryStatus,
} from "@/types/drivers/driver-profile.types";

export interface DriverStatusMeta {
  label: string;
  tagColor: string;
  dotColor: string;
}

const DRIVER_STATUS_MAP: Record<string, DriverStatusMeta> = {
  ACTIVE: { label: "Đang làm việc", tagColor: "success", dotColor: "#16a34a" },
  AVAILABLE: { label: "Sẵn sàng", tagColor: "success", dotColor: "#16a34a" },
  ON_TRIP: { label: "Đang chạy chuyến", tagColor: "processing", dotColor: "#2563eb" },
  ON_LEAVE: { label: "Đang nghỉ phép", tagColor: "warning", dotColor: "#d97706" },
  OFF_DUTY: { label: "Ngoài ca", tagColor: "default", dotColor: "#64748b" },
  INACTIVE: { label: "Ngừng hoạt động", tagColor: "default", dotColor: "#94a3b8" },
  SUSPENDED: { label: "Tạm đình chỉ", tagColor: "error", dotColor: "#dc2626" },
  TERMINATED: { label: "Đã nghỉ việc", tagColor: "error", dotColor: "#dc2626" },
};

const DRIVER_ROLE_MAP: Record<string, string> = {
  DRIVER: "Tài xế",
  DISPATCHER: "Điều phối viên",
  ADMIN: "Quản trị viên",
  PAYROLL: "Chuyên viên tính lương",
  PAYROLL_MANAGER: "Quản lý tính lương",
  ACCOUNTANT: "Kế toán",
  FLEET_MANAGER: "Quản lý đội xe",
};

const SALARY_TYPE_MAP: Record<string, string> = {
  // Backend lưu đơn giá theo dặm; mọi màn hình nhập và xem theo km (xem `driverSalary.ts`).
  PER_MILE: "Theo quãng đường (km)",
  PER_KM: "Theo quãng đường (km)",
  PER_TRIP: "Theo chuyến",
  MONTHLY: "Lương tháng cố định",
  WEEKLY: "Lương tuần cố định",
  HOURLY: "Theo giờ làm việc",
  FIXED: "Lương cố định",
  PERCENTAGE: "Theo phần trăm cước",
};

const TRIP_STATUS_MAP: Record<string, string> = {
  PLANNED: "Đã lập kế hoạch",
  SCHEDULED: "Đã lên lịch",
  DISPATCHED: "Đã điều phối",
  ACTIVE: "Đang chạy",
  IN_TRANSIT: "Đang vận chuyển",
  IN_PROGRESS: "Đang thực hiện",
  COMPLETED: "Hoàn thành",
  DELIVERED: "Đã giao hàng",
  CANCELLED: "Đã hủy",
  CANCELED: "Đã hủy",
};

export const getDriverStatusMeta = (
  status: string | null | undefined,
): DriverStatusMeta => {
  if (!status?.trim()) {
    return { label: "Chưa xác định", tagColor: "default", dotColor: "#94a3b8" };
  }
  const normalized = status.trim().toUpperCase();
  return (
    DRIVER_STATUS_MAP[normalized] ?? {
      label: status,
      tagColor: "default",
      dotColor: "#94a3b8",
    }
  );
};

export const formatDriverRole = (
  roleName: string | null | undefined,
): string => {
  if (!roleName?.trim()) return "Tài xế";
  const normalized = roleName.trim().toUpperCase().replace(/\s+/g, "_");
  return DRIVER_ROLE_MAP[normalized] ?? roleName;
};

export const formatSalaryType = (
  salaryType: string | null | undefined,
): string => {
  if (!salaryType?.trim()) return "Chưa cập nhật";
  const normalized = salaryType.trim().toUpperCase().replace(/\s+/g, "_");
  return SALARY_TYPE_MAP[normalized] ?? salaryType;
};

export const formatTripStatusLabel = (
  status: string | null | undefined,
): string => {
  if (!status?.trim()) return "—";
  const normalized = status.trim().toUpperCase().replace(/\s+/g, "_");
  return TRIP_STATUS_MAP[normalized] ?? status;
};

export const formatDriverTenure = (
  joinedDate: string | null | undefined,
  now = new Date(),
): string | null => {
  if (!joinedDate) return null;
  const start = new Date(joinedDate);
  if (!Number.isFinite(start.getTime())) return null;
  let months =
    (now.getFullYear() - start.getFullYear()) * 12 +
    (now.getMonth() - start.getMonth());
  if (now.getDate() < start.getDate()) months -= 1;
  months = Math.max(0, months);
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  if (years === 0 && remMonths === 0) return "Mới gia nhập";
  if (years === 0) return `${remMonths} tháng`;
  if (remMonths === 0) return `${years} năm`;
  return `${years} năm ${remMonths} tháng`;
};

export interface ComplianceDisplayMeta {
  label: string;
  tagColor: string;
  tone: "success" | "warning" | "error" | "neutral";
}

export const formatComplianceStatus = (
  compliance: DriverComplianceStatusView | null | undefined,
): ComplianceDisplayMeta => {
  if (!compliance || !compliance.hasActiveRecord) {
    return { label: "Chưa cập nhật", tagColor: "default", tone: "neutral" };
  }
  if (compliance.expiryStatus === "EXPIRED") {
    return { label: "Đã hết hạn", tagColor: "error", tone: "error" };
  }
  if (compliance.expiryStatus === "EXPIRING_SOON") {
    return { label: "Sắp hết hạn", tagColor: "warning", tone: "warning" };
  }
  return { label: "Còn hiệu lực", tagColor: "success", tone: "success" };
};

export const formatMinutes = (minutes: number | null | undefined): string => {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) return "—";
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = Math.max(0, Math.floor(minutes % 60));
  return `${hours}h ${remainingMinutes}m`;
};

export const daysUntil = (date: string | null | undefined, now = new Date()): number | null => {
  if (!date) return null;
  const timestamp = Date.parse(date);
  if (!Number.isFinite(timestamp)) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const expiry = new Date(timestamp);
  const expiryDay = new Date(expiry.getFullYear(), expiry.getMonth(), expiry.getDate()).getTime();
  return Math.ceil((expiryDay - today) / 86_400_000);
};

export const getExpiryTagColor = (status: DriverExpiryStatus | null | undefined): string => {
  if (status === "EXPIRED") return "red";
  if (status === "EXPIRING_SOON") return "orange";
  if (status === "VALID") return "green";
  return "default";
};

interface DriverStatusMeta {
  label: string;
}

const DRIVER_STATUS_MAP: Record<string, DriverStatusMeta> = {
  ACTIVE: { label: "Đang làm việc" },
  AVAILABLE: { label: "Sẵn sàng" },
  ON_TRIP: { label: "Đang chạy chuyến" },
  ON_LEAVE: { label: "Đang nghỉ phép" },
  OFF_DUTY: { label: "Ngoài ca" },
  INACTIVE: { label: "Ngừng hoạt động" },
  SUSPENDED: { label: "Tạm đình chỉ" },
  TERMINATED: { label: "Đã nghỉ việc" },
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

export const getDriverStatusMeta = (
  status: string | null | undefined,
): DriverStatusMeta => {
  if (!status?.trim()) {
    return { label: "Chưa xác định" };
  }
  const normalized = status.trim().toUpperCase();
  return (
    DRIVER_STATUS_MAP[normalized] ?? { label: status }
  );
};

export const formatSalaryType = (
  salaryType: string | null | undefined,
): string => {
  if (!salaryType?.trim()) return "Chưa cập nhật";
  const normalized = salaryType.trim().toUpperCase().replace(/\s+/g, "_");
  return SALARY_TYPE_MAP[normalized] ?? salaryType;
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

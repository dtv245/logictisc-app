/** Hạng bằng lái theo Luật Trật tự, an toàn giao thông đường bộ 2024 và xe tải mỗi hạng được lái. */

/** Các hạng gợi ý khi nhập. Backend nhận chữ tự do nên vẫn gõ được hạng cũ như FC. */
export const LICENSE_CLASSES = ["B", "C1", "C", "C1E", "CE", "FC"] as const;

/** Tải trọng chở (kg) mà từ đó xe chắc chắn cần hạng này, vì tổng trọng tải luôn lớn hơn tải trọng chở. */
const LIMITS = [
  { above: 7500, licenseClass: "C", tooLow: ["B", "B1", "B2", "C1", "C1E"] },
  { above: 3500, licenseClass: "C1", tooLow: ["B", "B1", "B2"] },
];

/** Hạng tối thiểu còn thiếu để lái xe này; `null` khi đủ hạng hoặc chưa đủ thông tin để kết luận. */
export const missingLicenseClass = (licenseClass?: string, capacityKg?: number | string | null): string | null => {
  const current = licenseClass?.trim().toUpperCase();
  const capacity = Number(capacityKg);
  if (!current || !capacity) return null;
  return LIMITS.find(({ above, tooLow }) => capacity > above && tooLow.includes(current))?.licenseClass ?? null;
};

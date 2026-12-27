import { describe, expect, it } from "vitest";

import { describeTruckPlace } from "@/utils/trucks/truckPlace";

const PLACES = [
  { latitude: 10.8405, longitude: 106.744, name: "Bãi xe Sóng Thần" },
  { latitude: 10.7725, longitude: 106.7895, name: "Kho Cát Lái" },
];
const at = (currentLocationLatitude: number | null, currentLocationLongitude: number | null) =>
  describeTruckPlace({ currentLocationLatitude, currentLocationLongitude }, PLACES);

describe("describeTruckPlace", () => {
  it("nói tên kho khi xe ở ngay đó, nói khoảng cách khi ở xa hơn", () => {
    expect(at(10.842, 106.745)).toEqual({ kind: "near", name: "Bãi xe Sóng Thần" });
    const away = at(10.7, 106.6);
    expect(away).toMatchObject({ kind: "away" });
    expect(away.kind === "away" && Math.round(away.km)).toBe(22);
  });

  it("quá xa mọi kho hoặc chưa có kho nào thì chỉ nói là đã có vị trí", () => {
    expect(at(21.03, 105.85)).toEqual({ kind: "known" });
    expect(describeTruckPlace({ currentLocationLatitude: 10.8, currentLocationLongitude: 106.7 }, [])).toEqual({ kind: "known" });
  });

  it("thiếu tọa độ thì nói chưa có vị trí", () => {
    expect(at(null, 106.7)).toEqual({ kind: "none" });
  });
});

import { beforeAll, describe, expect, it } from "vitest";
import type { TFunction } from "i18next";

import { initializeAppI18n } from "@/locales";
import { truckBody, truckCapacity, truckModel, truckPlate, truckStatusLabel, truckTypeLabel } from "@/utils/trucks/truckDisplay";

let t: TFunction;
beforeAll(async () => {
  t = (await initializeAppI18n({ locale: "vi", fallbackLocale: "vi" })).t;
});

describe("cách ghi xe", () => {
  it("ghi biển số, chưa có biển thì ghi số hiệu", () => {
    expect(truckPlate({ licensePlate: " 51C-482.16 ", number: "TRK-01" })).toBe("51C-482.16");
    expect(truckPlate({ licensePlate: "", number: "TRK-01" })).toBe("TRK-01");
    expect(truckPlate({})).toBe("—");
  });

  it("ghép hãng, đời và năm, bỏ phần còn thiếu", () => {
    expect(truckModel({ make: "Hino", model: "FC", year: 2022 })).toBe("Hino FC 2022");
    expect(truckModel({ make: "Hino", model: null, year: null })).toBe("Hino");
  });

  it("dịch tình trạng và loại thùng ở mọi kiểu chữ, giá trị lạ để nguyên", () => {
    expect(truckStatusLabel("in_use", t)).toBe("Đang chạy");
    expect(truckTypeLabel("BOX_TRUCK", t)).toBe("Thùng kín");
    expect(truckStatusLabel("PENDING", t)).toBe("PENDING");
  });

  it("ghi tải trọng bằng kg và gọn bằng tấn bên cạnh loại thùng", () => {
    expect(truckCapacity(20_000, "vi-VN")).toBe("20.000 kg");
    expect(truckCapacity(null, "vi-VN")).toBe("—");
    expect(truckBody({ type: "BOX_TRUCK", vehicleCapacity: 3500 }, t, "vi-VN")).toBe("Thùng kín 3,5 tấn");
    expect(truckBody({ type: "BOX_TRUCK", vehicleCapacity: undefined }, t, "vi-VN")).toBe("Thùng kín");
  });
});

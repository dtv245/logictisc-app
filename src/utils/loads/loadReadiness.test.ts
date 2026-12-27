import { describe, expect, it } from "vitest";

import { loadReadiness } from "@/utils/loads/loadReadiness";
import { loadRouteName } from "@/utils/loads/loadRouteName";

const address = (stop: string, city: string) =>
  Object.fromEntries(["Line1", "State", "ZipCode", "Country"].map((part) => [`${stop}Address${part}`, "x"]).concat([[`${stop}AddressCity`, city]]));

const complete = {
  customerId: "c1",
  ...address("origin", "Dĩ An"),
  ...address("destination", "Cần Thơ"),
  requestedPickupDate: "2026-12-25T06:00:00Z",
  requestedDeliveryDate: "2026-12-25T11:00:00Z",
  items: [{ description: "Nước", quantity: 4, unit: "PALLET", kgEach: 800 }],
  deliveryCostAmount: 6_800_000,
};

const missing = (values: Record<string, unknown>, minutes: number | null = 230) =>
  Object.fromEntries(loadReadiness(values, minutes).filter((check) => check.missing.length > 0).map((check) => [check.key, check.missing]));

describe("loadReadiness", () => {
  it("đủ thông tin thì mọi điều kiện đều đạt", () => {
    expect(missing(complete)).toEqual({});
  });

  it("nêu đúng thứ còn thiếu", () => {
    expect(missing({})).toEqual({
      route: ["customer", "pickup", "delivery"], schedule: ["pickupTime", "deliveryTime"], goods: ["goods"], weight: ["weight"], price: ["price"],
    });
    expect(missing({ ...complete, destinationAddressZipCode: " " })).toEqual({ route: ["delivery"] });
  });

  it("form còn trống thì chưa coi là lỗi", () => {
    expect(loadReadiness({}, null).every(({ isStarted }) => !isStarted)).toBe(true);
    expect(loadReadiness({ customerId: "c1" }, null)[0]).toMatchObject({ key: "route", isStarted: true });
  });

  it("giờ giao phải sau giờ lấy cộng thời gian chạy", () => {
    expect(missing({ ...complete, requestedDeliveryDate: "2026-12-25T05:00:00Z" })).toEqual({ schedule: ["deliveryOrder"] });
    expect(missing({ ...complete, requestedDeliveryDate: "2026-12-25T09:00:00Z" })).toEqual({ schedule: ["deliveryTooSoon"] });
    expect(missing({ ...complete, requestedDeliveryDate: "2026-12-25T09:00:00Z" }, null)).toEqual({});
  });

  it("nêu tên dòng hàng chưa có số kg", () => {
    const checks = loadReadiness({ ...complete, items: [{ description: "Tủ trưng bày", quantity: 2, unit: "CRATE" }] }, null);
    expect(checks.find(({ key }) => key === "weight")).toMatchObject({ missing: ["weight"], rows: ["Tủ trưng bày"] });
  });
});

describe("loadRouteName", () => {
  it("đặt tên theo tuyến, thiếu một đầu thì để trống", () => {
    expect(loadRouteName(complete as never)).toBe("Dĩ An → Cần Thơ");
    expect(loadRouteName({ originAddressLine1: "KCN Sóng Thần", destinationAddressCity: "Cần Thơ" })).toBe("KCN Sóng Thần → Cần Thơ");
    expect(loadRouteName({ originAddressCity: "Dĩ An" })).toBe("");
  });
});

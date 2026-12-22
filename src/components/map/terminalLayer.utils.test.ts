import { describe, expect, it } from "vitest";

import {
  buildTerminalFeatureCollection,
  buildTerminalPopupHtml,
  terminalIconId,
} from "@/components/map/terminalLayer.utils";
import type { LocatedTerminal } from "@/hooks/tms-flow/useMapTerminals";

const terminal = (overrides: Partial<LocatedTerminal> = {}): LocatedTerminal => ({
  id: "t-1",
  name: "Kho Tân Vạn",
  code: "VNTVN",
  countryCode: "VN",
  type: "INLAND_DEPOT",
  addressLine1: "Xa lộ Hà Nội",
  addressCity: "Dĩ An",
  addressState: "Bình Dương",
  addressZipCode: "75000",
  addressCountry: "Việt Nam",
  latitude: 10.9,
  longitude: 106.8,
  workingHoursOpen: "07:00:00",
  workingHoursClose: "18:30:00",
  createdAt: "2026-12-01T00:00:00Z",
  ...overrides,
});

describe("TerminalLayer helpers", () => {
  it("picks the map icon from the terminal type", () => {
    expect(terminalIconId("SEA_PORT")).toBe("facility-port");
    expect(terminalIconId("RAIL_TERMINAL")).toBe("facility-rail");
    expect(terminalIconId("AIR_CARGO")).toBe("facility-airport");
    expect(terminalIconId("INLAND_DEPOT")).toBe("facility-warehouse");
    expect(terminalIconId("SOMETHING_NEW")).toBe("facility-warehouse");
  });

  it("places each terminal at its entered [lng, lat]", () => {
    const collection = buildTerminalFeatureCollection([terminal(), terminal({ id: "t-2", type: "SEA_PORT", name: "Cảng Cát Lái", latitude: 10.76, longitude: 106.79 })]);
    expect(collection.features).toEqual([
      expect.objectContaining({
        geometry: { type: "Point", coordinates: [106.8, 10.9] },
        properties: { id: "t-1", icon: "facility-warehouse", name: "Kho Tân Vạn" },
      }),
      expect.objectContaining({
        geometry: { type: "Point", coordinates: [106.79, 10.76] },
        properties: { id: "t-2", icon: "facility-port", name: "Cảng Cát Lái" },
      }),
    ]);
  });

  it("escapes terminal text in the popup and shows address and hours", () => {
    const html = buildTerminalPopupHtml(terminal({ name: "<b>Kho</b>" }), { type: "Kho nội địa", workingHours: "Giờ làm việc" });
    expect(html).toContain("&lt;b&gt;Kho&lt;/b&gt;");
    expect(html).not.toContain("<b>Kho</b>");
    expect(html).toContain("Xa lộ Hà Nội, Dĩ An, Bình Dương, Việt Nam, 75000");
    expect(html).toContain("Giờ làm việc: 07:00–18:30");
    expect(html).toContain("10.900000, 106.800000");
  });
});

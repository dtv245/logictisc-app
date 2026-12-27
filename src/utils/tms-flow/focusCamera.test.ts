import { describe, expect, it } from "vitest";

import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import { planFocusCamera } from "@/utils/tms-flow/focusCamera";

const truck: MapboxLngLat = [106.67, 10.77];
const pickup: MapboxLngLat = [106.7, 10.8];
const dropoff: MapboxLngLat = [105.78, 19.8];

describe("planFocusCamera", () => {
  it("một điểm, hoặc nhiều điểm trùng nhau, thì bay tới điểm đó", () => {
    expect(planFocusCamera([truck])).toEqual({ kind: "fly", center: truck, zoom: 11 });
    expect(planFocusCamera([truck, truck])).toMatchObject({ kind: "fly", center: truck });
  });

  it("nhiều điểm thì lấy khung nhỏ nhất chứa đủ", () => {
    expect(planFocusCamera([truck, pickup, dropoff])).toEqual({
      kind: "fit",
      bounds: [[105.78, 10.77], [106.7, 19.8]],
      maxZoom: 13.5,
    });
  });

  it("chịu được tuyến đường dài hàng trăm nghìn điểm", () => {
    const line = Array.from({ length: 200_000 }, (_, index): MapboxLngLat => [105 + index / 200_000, 10]);
    expect(planFocusCamera(line)).toMatchObject({ kind: "fit", bounds: [[105, 10], [105.999995, 10]] });
  });

  it("không có gì để xem thì giữ nguyên khung nhìn", () => {
    expect(planFocusCamera([])).toBeNull();
  });
});

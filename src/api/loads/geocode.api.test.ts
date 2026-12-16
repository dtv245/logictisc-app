import dayjs from "dayjs";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildAddressQueryCandidates,
  clearAddressGeocodeCache,
  geocodeAddressCoordinates,
  prepareCreateLoadValues,
} from "@/api/loads/geocode.api";

describe("geocode.api", () => {
  afterEach(() => {
    clearAddressGeocodeCache();
    vi.restoreAllMocks();
  });

  it("không tạo truy vấn khi chỉ có quốc gia mặc định", () => {
    expect(buildAddressQueryCandidates({ country: "USA" })).toEqual([]);
  });

  it("tạo danh sách truy vấn từ chi tiết đến thành phố/quốc gia", () => {
    expect(
      buildAddressQueryCandidates({
        line1: "25 Nguyễn Văn Linh",
        city: "Hồ Chí Minh",
        state: "Hồ Chí Minh",
        zipCode: "700000",
        country: "Việt Nam",
      }),
    ).toEqual([
      "25 Nguyễn Văn Linh, Hồ Chí Minh, 700000, Việt Nam",
      "25 Nguyễn Văn Linh, Hồ Chí Minh",
      "Hồ Chí Minh, Việt Nam",
      "Hồ Chí Minh",
      "700000, Việt Nam",
    ]);
  });

  it("đọc đúng [lng, lat] từ Photon API và lưu cache", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        features: [{ geometry: { coordinates: [106.660172, 10.762622] } }],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const address = {
      line1: "25 Nguyễn Văn Linh",
      city: "Hồ Chí Minh",
      country: "Việt Nam",
    };

    const first = await geocodeAddressCoordinates(address, {
      baseUrl: "https://photon.komoot.io/api",
    });
    const second = await geocodeAddressCoordinates(address, {
      baseUrl: "https://photon.komoot.io/api",
    });

    expect(first).toEqual({ latitude: 10.762622, longitude: 106.660172 });
    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("prepareCreateLoadValues tự điền tọa độ từ địa chỉ và fallback 0 khi không geocode được", async () => {
    const resolveCoordinates = vi
      .fn()
      .mockResolvedValueOnce({ latitude: 10.762622, longitude: 106.660172 })
      .mockResolvedValueOnce(null);

    const result = await prepareCreateLoadValues(
      {
        name: "Đơn HCM - HN",
        customerId: "cust-1",
        distance: 994.2,
        deliveryCostAmount: 1500,
        originAddressLine1: "25 Nguyễn Văn Linh",
        originAddressCity: "Hồ Chí Minh",
        originAddressState: "Hồ Chí Minh",
        originAddressZipCode: "700000",
        originAddressCountry: "Việt Nam",
        destinationAddressLine1: "Kho nội bộ",
        destinationAddressCity: "Hà Nội",
        destinationAddressState: "Hà Nội",
        destinationAddressZipCode: "100000",
        destinationAddressCountry: "Việt Nam",
        requestedPickupDate: dayjs("2026-12-20T08:00:00.000Z"),
        isHazmat: false,
        hazmatClass: "Class 3",
        unNumber: "UN1203",
      },
      { resolveCoordinates },
    );

    expect(result.originLocationLatitude).toBe(10.762622);
    expect(result.originLocationLongitude).toBe(106.660172);
    expect(result.destinationLocationLatitude).toBe(0);
    expect(result.destinationLocationLongitude).toBe(0);
    expect(result.requestedPickupDate).toBe("2026-12-20T08:00:00.000Z");
    expect(result.hazmatClass).toBeUndefined();
    expect(result.unNumber).toBeUndefined();
  });

  it("prepareCreateLoadValues giữ nguyên tọa độ nếu người dùng đã nhập sẵn", async () => {
    const resolveCoordinates = vi.fn();

    const result = await prepareCreateLoadValues(
      {
        originLocationLatitude: 32.7767,
        originLocationLongitude: -96.797,
        destinationLocationLatitude: 30.2672,
        destinationLocationLongitude: -97.7431,
      },
      { resolveCoordinates },
    );

    expect(resolveCoordinates).not.toHaveBeenCalled();
    expect(result.originLocationLatitude).toBe(32.7767);
    expect(result.originLocationLongitude).toBe(-96.797);
    expect(result.destinationLocationLatitude).toBe(30.2672);
    expect(result.destinationLocationLongitude).toBe(-97.7431);
  });
});

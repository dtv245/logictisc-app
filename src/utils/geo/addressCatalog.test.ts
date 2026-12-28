import { describe, expect, it } from "vitest";

import { loadAddressCatalog, normalizeLocationText } from "@/utils/geo/addressCatalog";

describe("addressCatalog", () => {
  it("chuẩn hóa tìm kiếm không phân biệt dấu tiếng Việt", () => {
    expect(normalizeLocationText("Hồ Chí Minh")).toBe("ho chi minh");
    expect(normalizeLocationText("Đà Nẵng")).toBe("da nang");
    expect(normalizeLocationText("  Việt Nam ")).toBe("viet nam");
  });

  it("lọc đúng Bang/Tỉnh, Thành phố và Mã bưu chính theo Quốc gia (Việt Nam & USA)", async () => {
    const catalog = await loadAddressCatalog();

    const countries = catalog.getCountries();
    expect(countries[0].isoCode).toBe("VN");
    expect(countries[1].isoCode).toBe("US");

    const vnStates = catalog.getStates("Việt Nam");
    expect(vnStates.some((s) => s.isoCode === "SG")).toBe(true);
    expect(vnStates.some((s) => s.isoCode === "HN")).toBe(true);

    const hcmCities = catalog.getCities("Việt Nam", "Hồ Chí Minh");
    expect(hcmCities.length).toBeGreaterThan(0);
    expect(hcmCities.every((c) => c.stateCode === "SG")).toBe(true);

    const hcmZips = catalog.getPostalCodes({
      countryInput: "Việt Nam",
      stateInput: "Hồ Chí Minh",
    });
    expect(hcmZips.some((z) => z.zipCode === "700000")).toBe(true);
    expect(hcmZips.every((z) => z.stateCode === "SG")).toBe(true);

    const txZips = catalog.getPostalCodes({
      countryInput: "USA",
      stateInput: "TX",
      cityInput: "Dallas",
    });
    expect(txZips.some((z) => z.zipCode === "75001" || z.zipCode === "75201")).toBe(true);
  });

  it("tra ngược được Quốc gia / Bang-Tỉnh / Thành phố / Tọa độ từ mã bưu chính", async () => {
    const catalog = await loadAddressCatalog();

    const vnZip = catalog.resolvePostalCode("550000");
    expect(vnZip).toMatchObject({
      zipCode: "550000",
      stateName: "Đà Nẵng",
      countryCode: "VN",
      countryName: "Việt Nam",
    });
    expect(vnZip?.latitude).toBeDefined();
    expect(vnZip?.longitude).toBeDefined();

    const usZip = catalog.resolvePostalCode("78701");
    expect(usZip).toMatchObject({
      zipCode: "78701",
      city: "Austin",
      stateCode: "TX",
      countryCode: "US",
    });
  });
});

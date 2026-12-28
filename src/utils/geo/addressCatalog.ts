/**
 * Danh mục địa lý đa cấp (Quốc gia → Bang/Tỉnh → Thành phố → Mã bưu chính)
 * sử dụng thư viện `country-state-city` (lazy-load để không phình bundle khởi động)
 * kết hợp bảng mã bưu chính 63 tỉnh/thành Việt Nam và các trung tâm logistics Mỹ.
 */
import type { ICity, ICountry, IState } from "country-state-city";

import type {
  AddressCatalog,
  CityOptionItem,
  CountryOptionItem,
  PostalCodeEntry,
  StateOptionItem,
} from "@/types/address/addressCatalog.types";
import { US_HUB_POSTAL_CODES, VN_PROVINCE_POSTAL_CODES } from "@/constants/postalCodes";

interface CountryStateCityModule {
  Country: {
    getAllCountries: () => ICountry[];
    getCountryByCode: (isoCode: string) => ICountry | undefined;
  };
  State: {
    getStatesOfCountry: (countryCode: string) => IState[];
  };
  City: {
    getCitiesOfState: (countryCode: string, stateCode: string) => ICity[];
    getCitiesOfCountry: (countryCode: string) => ICity[] | undefined;
  };
}

/** Chuẩn hóa chuỗi tìm kiếm không phân biệt dấu tiếng Việt và hoa/thường. */
export const normalizeLocationText = (value: unknown): string => {
  if (typeof value !== "string") return "";
  return value
    .trim()
    .replace(/[đĐ]/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
};

const parseCoordinate = (value?: string | null): number | undefined => {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed * 1_000_000) / 1_000_000 : undefined;
};

const COUNTRY_ALIASES: Record<string, string> = {
  usa: "US",
  us: "US",
  "united states": "US",
  "united states of america": "US",
  "hoa ky": "US",
  my: "US",
  vn: "VN",
  vietnam: "VN",
  "viet nam": "VN",
};

const COUNTRY_DISPLAY_OVERRIDES: Record<string, { displayName: string; value: string }> = {
  VN: { displayName: "Việt Nam (VN)", value: "Việt Nam" },
  US: { displayName: "Hoa Kỳ (USA)", value: "USA" },
};

const PRIORITY_COUNTRY_ORDER = ["VN", "US"];

const createCatalog = (mod: CountryStateCityModule): AddressCatalog => {
  const allCountriesRaw = mod.Country.getAllCountries();

  const countries: CountryOptionItem[] = allCountriesRaw
    .map((country): CountryOptionItem => {
      const override = COUNTRY_DISPLAY_OVERRIDES[country.isoCode];
      return {
        isoCode: country.isoCode,
        name: country.name,
        displayName: override ? override.displayName : `${country.name} (${country.isoCode})`,
        value: override ? override.value : country.name,
        flag: country.flag ?? "",
      };
    })
    .sort((a, b) => {
      const aPriority = PRIORITY_COUNTRY_ORDER.indexOf(a.isoCode);
      const bPriority = PRIORITY_COUNTRY_ORDER.indexOf(b.isoCode);
      if (aPriority !== -1 && bPriority !== -1) return aPriority - bPriority;
      if (aPriority !== -1) return -1;
      if (bPriority !== -1) return 1;
      return a.name.localeCompare(b.name);
    });

  const countryByIso = new Map(countries.map((c) => [c.isoCode, c]));
  const statesCache = new Map<string, StateOptionItem[]>();

  const getStatesForCountryCode = (countryCode: string): StateOptionItem[] => {
    const cached = statesCache.get(countryCode);
    if (cached) return cached;
    const states = mod.State.getStatesOfCountry(countryCode).map(
      (state): StateOptionItem => ({
        isoCode: state.isoCode,
        countryCode: state.countryCode,
        name: state.name,
        latitude: parseCoordinate(state.latitude),
        longitude: parseCoordinate(state.longitude),
      }),
    );
    statesCache.set(countryCode, states);
    return states;
  };

  // Dựng bảng mã bưu chính tổng hợp (VN + US) kèm tọa độ chuẩn
  const postalCodes: PostalCodeEntry[] = [];
  const vnCountry = countryByIso.get("VN");
  const vnStates = getStatesForCountryCode("VN");
  for (const state of vnStates) {
    const entries = VN_PROVINCE_POSTAL_CODES[state.isoCode];
    if (!entries) continue;
    for (const item of entries) {
      postalCodes.push({
        zipCode: item.zipCode,
        city: item.city ?? state.name,
        stateCode: state.isoCode,
        stateName: state.name,
        countryCode: "VN",
        countryName: vnCountry?.value ?? "Việt Nam",
        latitude: state.latitude,
        longitude: state.longitude,
      });
    }
  }
  const usCountry = countryByIso.get("US");
  for (const item of US_HUB_POSTAL_CODES) {
    postalCodes.push({
      zipCode: item.zipCode,
      city: item.city,
      stateCode: item.stateCode,
      stateName: item.stateName,
      countryCode: "US",
      countryName: usCountry?.value ?? "USA",
      latitude: item.latitude,
      longitude: item.longitude,
    });
  }

  const resolveCountry = (input?: unknown): CountryOptionItem | null => {
    const normalized = normalizeLocationText(input);
    if (!normalized) return null;

    const aliasIso = COUNTRY_ALIASES[normalized];
    if (aliasIso) return countryByIso.get(aliasIso) ?? null;

    const upper = normalized.toUpperCase();
    if (countryByIso.has(upper)) return countryByIso.get(upper) ?? null;

    return (
      countries.find(
        (c) =>
          normalizeLocationText(c.name) === normalized ||
          normalizeLocationText(c.value) === normalized ||
          normalizeLocationText(c.displayName) === normalized,
      ) ?? null
    );
  };

  const getStates = (countryInput?: unknown): StateOptionItem[] => {
    const country = resolveCountry(countryInput);
    if (country) {
      return getStatesForCountryCode(country.isoCode);
    }
    return [...getStatesForCountryCode("VN"), ...getStatesForCountryCode("US")];
  };

  const resolveState = (countryInput?: unknown, stateInput?: unknown): StateOptionItem | null => {
    const normalized = normalizeLocationText(stateInput);
    if (!normalized) return null;
    const matchIn = (states: StateOptionItem[]) =>
      states.find(
        (s) =>
          normalizeLocationText(s.isoCode) === normalized ||
          normalizeLocationText(s.name) === normalized,
      ) ?? null;

    const scopedMatch = matchIn(getStates(countryInput));
    if (scopedMatch) return scopedMatch;

    // Fallback VN + US phòng trường hợp người dùng gõ tỉnh Việt Nam khi ô Quốc gia vẫn đang để mặc định "USA"
    return matchIn([...getStatesForCountryCode("VN"), ...getStatesForCountryCode("US")]);
  };

  const mapCities = (
    rawCities: ICity[],
    countryCode: string,
    stateMap: Map<string, StateOptionItem>,
  ): CityOptionItem[] => {
    const countryName = countryByIso.get(countryCode)?.value ?? countryCode;
    return rawCities.map((city) => {
      const state = stateMap.get(city.stateCode);
      return {
        name: city.name,
        stateCode: city.stateCode,
        stateName: state?.name ?? city.stateCode,
        countryCode,
        countryName,
        latitude: parseCoordinate(city.latitude) ?? state?.latitude,
        longitude: parseCoordinate(city.longitude) ?? state?.longitude,
      };
    });
  };

  const getCities = (
    countryInput?: unknown,
    stateInput?: unknown,
    limit = 300,
  ): CityOptionItem[] => {
    const country = resolveCountry(countryInput);
    const state = resolveState(countryInput, stateInput);

    if (state) {
      const stateMap = new Map([[state.isoCode, state]]);
      const rawCities = mod.City.getCitiesOfState(state.countryCode, state.isoCode);
      const mapped = mapCities(rawCities, state.countryCode, stateMap);
      // Đảm bảo tên tỉnh/thành trực thuộc trung ương (ví dụ Đà Nẵng, Hà Nội, Hồ Chí Minh) luôn có mặt
      const hasProvinceSelf = mapped.some(
        (city) => normalizeLocationText(city.name) === normalizeLocationText(state.name),
      );
      if (!hasProvinceSelf) {
        const countryName = countryByIso.get(state.countryCode)?.value ?? state.countryCode;
        mapped.unshift({
          name: state.name,
          stateCode: state.isoCode,
          stateName: state.name,
          countryCode: state.countryCode,
          countryName,
          latitude: state.latitude,
          longitude: state.longitude,
        });
      }
      return mapped.slice(0, limit);
    }

    if (country) {
      const states = getStatesForCountryCode(country.isoCode);
      const stateMap = new Map(states.map((s) => [s.isoCode, s]));
      const rawCities = mod.City.getCitiesOfCountry(country.isoCode) ?? [];
      return mapCities(rawCities.slice(0, limit), country.isoCode, stateMap);
    }

    // Chưa chọn quốc gia/bang: hiển thị các thành phố từ bảng mã bưu chính VN + US
    return postalCodes.slice(0, limit).map((entry) => ({
      name: entry.city,
      stateCode: entry.stateCode,
      stateName: entry.stateName,
      countryCode: entry.countryCode,
      countryName: entry.countryName,
      latitude: entry.latitude,
      longitude: entry.longitude,
    }));
  };

  const resolveCity = (
    countryInput?: unknown,
    stateInput?: unknown,
    cityInput?: unknown,
  ): CityOptionItem | null => {
    const normalized = normalizeLocationText(cityInput);
    if (!normalized) return null;

    const state = resolveState(countryInput, stateInput);
    if (state) {
      const cities = getCities(state.countryCode, state.isoCode, 5000);
      return cities.find((c) => normalizeLocationText(c.name) === normalized) ?? null;
    }

    const country = resolveCountry(countryInput);
    if (country) {
      const states = getStatesForCountryCode(country.isoCode);
      const stateMap = new Map(states.map((s) => [s.isoCode, s]));
      const rawCities = mod.City.getCitiesOfCountry(country.isoCode) ?? [];
      const found = rawCities.find((c) => normalizeLocationText(c.name) === normalized);
      if (found) {
        return mapCities([found], country.isoCode, stateMap)[0] ?? null;
      }
    }

    const fromPostal = postalCodes.find(
      (p) =>
        normalizeLocationText(p.city) === normalized ||
        normalizeLocationText(p.stateName) === normalized,
    );
    if (fromPostal) {
      return {
        name: fromPostal.city,
        stateCode: fromPostal.stateCode,
        stateName: fromPostal.stateName,
        countryCode: fromPostal.countryCode,
        countryName: fromPostal.countryName,
        latitude: fromPostal.latitude,
        longitude: fromPostal.longitude,
      };
    }

    // Fallback tra theo tên tỉnh/thành VN + US khi ô Quốc gia chưa đổi khỏi mặc định
    const fallbackState = resolveState(undefined, cityInput);
    if (fallbackState) {
      const countryName =
        countryByIso.get(fallbackState.countryCode)?.value ?? fallbackState.countryCode;
      return {
        name: fallbackState.name,
        stateCode: fallbackState.isoCode,
        stateName: fallbackState.name,
        countryCode: fallbackState.countryCode,
        countryName,
        latitude: fallbackState.latitude,
        longitude: fallbackState.longitude,
      };
    }
    return null;
  };

  const getPostalCodes = (filter?: {
    countryInput?: unknown;
    stateInput?: unknown;
    cityInput?: unknown;
  }): PostalCodeEntry[] => {
    const country = resolveCountry(filter?.countryInput);
    const state = resolveState(filter?.countryInput, filter?.stateInput);
    const normalizedCity = normalizeLocationText(filter?.cityInput);

    let list = postalCodes;
    if (country) {
      list = list.filter((item) => item.countryCode === country.isoCode);
    }
    if (state) {
      list = list.filter(
        (item) =>
          item.countryCode === state.countryCode &&
          normalizeLocationText(item.stateCode) === normalizeLocationText(state.isoCode),
      );
    }
    if (normalizedCity) {
      const byCity = list.filter((item) => {
        const itemCity = normalizeLocationText(item.city);
        const itemState = normalizeLocationText(item.stateName);
        return (
          itemCity === normalizedCity ||
          itemCity.includes(normalizedCity) ||
          normalizedCity.includes(itemCity) ||
          itemState === normalizedCity
        );
      });
      if (byCity.length > 0) {
        return byCity;
      }
    }
    return list;
  };

  const resolvePostalCode = (
    zipInput?: unknown,
    countryInput?: unknown,
  ): PostalCodeEntry | null => {
    const normalizedZip = normalizeLocationText(zipInput);
    if (!normalizedZip) return null;
    const country = resolveCountry(countryInput);
    const scoped = country
      ? postalCodes.filter((item) => item.countryCode === country.isoCode)
      : postalCodes;
    return (
      scoped.find((item) => normalizeLocationText(item.zipCode) === normalizedZip) ??
      postalCodes.find((item) => normalizeLocationText(item.zipCode) === normalizedZip) ??
      null
    );
  };

  return {
    getCountries: () => countries,
    resolveCountry,
    getStates,
    resolveState,
    getCities,
    resolveCity,
    getPostalCodes,
    resolvePostalCode,
  };
};

let catalogPromise: Promise<AddressCatalog> | null = null;

/** Lazy-load thư viện `country-state-city` một lần duy nhất và tái sử dụng toàn ứng dụng. */
export const loadAddressCatalog = (): Promise<AddressCatalog> => {
  if (!catalogPromise) {
    catalogPromise = import("country-state-city").then((mod) =>
      createCatalog(mod as unknown as CountryStateCityModule),
    );
  }
  return catalogPromise;
};

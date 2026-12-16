/**
 * Danh mục địa lý đa cấp (Quốc gia → Bang/Tỉnh → Thành phố → Mã bưu chính)
 * sử dụng thư viện `country-state-city` (lazy-load để không phình bundle khởi động)
 * kết hợp bảng mã bưu chính 63 tỉnh/thành Việt Nam và các trung tâm logistics Mỹ.
 */
import type { ICity, ICountry, IState } from "country-state-city";

export interface CountryOptionItem {
  isoCode: string;
  name: string;
  displayName: string;
  value: string;
  flag: string;
}

export interface StateOptionItem {
  isoCode: string;
  countryCode: string;
  name: string;
  latitude?: number;
  longitude?: number;
}

export interface CityOptionItem {
  name: string;
  stateCode: string;
  stateName: string;
  countryCode: string;
  countryName: string;
  latitude?: number;
  longitude?: number;
}

export interface PostalCodeEntry {
  zipCode: string;
  city: string;
  stateCode: string;
  stateName: string;
  countryCode: string;
  countryName: string;
  latitude?: number;
  longitude?: number;
}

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

/** Mã bưu chính chuẩn 6 chữ số (VNPOST) cho toàn bộ 63 tỉnh/thành Việt Nam theo isoCode của country-state-city. */
const VN_PROVINCE_POSTAL_CODES: Record<string, Array<{ zipCode: string; city?: string }>> = {
  HN: [{ zipCode: "100000", city: "Hà Nội" }, { zipCode: "110000", city: "Hà Nội (Ba Đình)" }, { zipCode: "120000", city: "Hà Nội (Cầu Giấy)" }],
  SG: [{ zipCode: "700000", city: "Ho Chi Minh City" }, { zipCode: "710000", city: "Ho Chi Minh City (Quận 1)" }, { zipCode: "756000", city: "Ho Chi Minh City (Quận 7)" }],
  DN: [{ zipCode: "550000", city: "Đà Nẵng" }],
  HP: [{ zipCode: "180000", city: "Hải Phòng" }],
  CT: [{ zipCode: "900000", city: "Cần Thơ" }],
  "57": [{ zipCode: "820000", city: "Thủ Dầu Một" }, { zipCode: "824000", city: "Dĩ An" }],
  "39": [{ zipCode: "810000", city: "Biên Hòa" }],
  "43": [{ zipCode: "790000", city: "Vũng Tàu" }],
  "56": [{ zipCode: "220000", city: "Bắc Ninh" }],
  "13": [{ zipCode: "200000", city: "Hạ Long" }],
  "34": [{ zipCode: "650000", city: "Nha Trang" }],
  "35": [{ zipCode: "670000", city: "Đà Lạt" }],
  "26": [{ zipCode: "530000", city: "Huế" }],
  "22": [{ zipCode: "460000", city: "Vinh" }],
  "21": [{ zipCode: "440000", city: "Thanh Hóa" }],
  "61": [{ zipCode: "170000", city: "Hải Dương" }],
  "66": [{ zipCode: "160000", city: "Hưng Yên" }],
  "70": [{ zipCode: "280000", city: "Vĩnh Yên" }],
  "69": [{ zipCode: "250000", city: "Thái Nguyên" }],
  "54": [{ zipCode: "230000", city: "Bắc Giang" }],
  "41": [{ zipCode: "850000", city: "Tân An" }],
  "46": [{ zipCode: "860000", city: "Mỹ Tho" }],
  "44": [{ zipCode: "880000", city: "Long Xuyên" }],
  "47": [{ zipCode: "920000", city: "Rạch Giá" }],
  "45": [{ zipCode: "870000", city: "Cao Lãnh" }],
  "50": [{ zipCode: "930000", city: "Bến Tre" }],
  "49": [{ zipCode: "890000", city: "Vĩnh Long" }],
  "51": [{ zipCode: "940000", city: "Trà Vinh" }],
  "52": [{ zipCode: "950000", city: "Sóc Trăng" }],
  "55": [{ zipCode: "960000", city: "Bạc Liêu" }],
  "59": [{ zipCode: "970000", city: "Cà Mau" }],
  "73": [{ zipCode: "910000", city: "Vị Thanh" }],
  "58": [{ zipCode: "830000", city: "Đồng Xoài" }],
  "37": [{ zipCode: "840000", city: "Tây Ninh" }],
  "40": [{ zipCode: "800000", city: "Phan Thiết" }],
  "36": [{ zipCode: "660000", city: "Phan Rang-Tháp Chàm" }],
  "33": [{ zipCode: "630000", city: "Buôn Ma Thuột" }],
  "72": [{ zipCode: "640000", city: "Gia Nghĩa" }],
  "30": [{ zipCode: "600000", city: "Pleiku" }],
  "28": [{ zipCode: "580000", city: "Kon Tum" }],
  "32": [{ zipCode: "620000", city: "Tuy Hòa" }],
  "31": [{ zipCode: "590000", city: "Quy Nhơn" }],
  "29": [{ zipCode: "570000", city: "Quảng Ngãi" }],
  "27": [{ zipCode: "560000", city: "Tam Kỳ" }],
  "25": [{ zipCode: "520000", city: "Đông Hà" }],
  "24": [{ zipCode: "510000", city: "Đồng Hới" }],
  "23": [{ zipCode: "480000", city: "Hà Tĩnh" }],
  "18": [{ zipCode: "430000", city: "Ninh Bình" }],
  "67": [{ zipCode: "420000", city: "Nam Định" }],
  "20": [{ zipCode: "410000", city: "Thái Bình" }],
  "63": [{ zipCode: "400000", city: "Phủ Lý" }],
  "14": [{ zipCode: "350000", city: "Hòa Bình" }],
  "05": [{ zipCode: "360000", city: "Sơn La" }],
  "71": [{ zipCode: "380000", city: "Điện Biên Phủ" }],
  "01": [{ zipCode: "390000", city: "Lai Châu" }],
  "02": [{ zipCode: "330000", city: "Lào Cai" }],
  "06": [{ zipCode: "320000", city: "Yên Bái" }],
  "68": [{ zipCode: "290000", city: "Việt Trì" }],
  "07": [{ zipCode: "300000", city: "Tuyên Quang" }],
  "03": [{ zipCode: "310000", city: "Hà Giang" }],
  "04": [{ zipCode: "270000", city: "Cao Bằng" }],
  "53": [{ zipCode: "260000", city: "Bắc Kạn" }],
  "09": [{ zipCode: "240000", city: "Lạng Sơn" }],
};

/** Mã bưu chính (ZIP) cho các bang và trung tâm logistics chính tại Mỹ. */
const US_HUB_POSTAL_CODES: Array<{
  zipCode: string;
  city: string;
  stateCode: string;
  stateName: string;
  latitude: number;
  longitude: number;
}> = [
  { zipCode: "75001", city: "Dallas", stateCode: "TX", stateName: "Texas", latitude: 32.9618, longitude: -96.8292 },
  { zipCode: "75201", city: "Dallas", stateCode: "TX", stateName: "Texas", latitude: 32.7876, longitude: -96.7985 },
  { zipCode: "78701", city: "Austin", stateCode: "TX", stateName: "Texas", latitude: 30.2672, longitude: -97.7431 },
  { zipCode: "77001", city: "Houston", stateCode: "TX", stateName: "Texas", latitude: 29.7604, longitude: -95.3698 },
  { zipCode: "78201", city: "San Antonio", stateCode: "TX", stateName: "Texas", latitude: 29.4241, longitude: -98.4936 },
  { zipCode: "76101", city: "Fort Worth", stateCode: "TX", stateName: "Texas", latitude: 32.7555, longitude: -97.3308 },
  { zipCode: "79901", city: "El Paso", stateCode: "TX", stateName: "Texas", latitude: 31.7619, longitude: -106.485 },
  { zipCode: "90001", city: "Los Angeles", stateCode: "CA", stateName: "California", latitude: 33.9731, longitude: -118.2479 },
  { zipCode: "94102", city: "San Francisco", stateCode: "CA", stateName: "California", latitude: 37.7749, longitude: -122.4194 },
  { zipCode: "92101", city: "San Diego", stateCode: "CA", stateName: "California", latitude: 32.7157, longitude: -117.1611 },
  { zipCode: "94601", city: "Oakland", stateCode: "CA", stateName: "California", latitude: 37.8044, longitude: -122.2712 },
  { zipCode: "10001", city: "New York", stateCode: "NY", stateName: "New York", latitude: 40.7506, longitude: -73.9971 },
  { zipCode: "14201", city: "Buffalo", stateCode: "NY", stateName: "New York", latitude: 42.8864, longitude: -78.8784 },
  { zipCode: "60601", city: "Chicago", stateCode: "IL", stateName: "Illinois", latitude: 41.8858, longitude: -87.6181 },
  { zipCode: "33101", city: "Miami", stateCode: "FL", stateName: "Florida", latitude: 25.7617, longitude: -80.1918 },
  { zipCode: "32201", city: "Jacksonville", stateCode: "FL", stateName: "Florida", latitude: 30.3322, longitude: -81.6557 },
  { zipCode: "33601", city: "Tampa", stateCode: "FL", stateName: "Florida", latitude: 27.9506, longitude: -82.4572 },
  { zipCode: "32801", city: "Orlando", stateCode: "FL", stateName: "Florida", latitude: 28.5383, longitude: -81.3792 },
  { zipCode: "30301", city: "Atlanta", stateCode: "GA", stateName: "Georgia", latitude: 33.749, longitude: -84.388 },
  { zipCode: "31401", city: "Savannah", stateCode: "GA", stateName: "Georgia", latitude: 32.0809, longitude: -81.0912 },
  { zipCode: "98101", city: "Seattle", stateCode: "WA", stateName: "Washington", latitude: 47.6062, longitude: -122.3321 },
  { zipCode: "98401", city: "Tacoma", stateCode: "WA", stateName: "Washington", latitude: 47.2529, longitude: -122.4443 },
  { zipCode: "85001", city: "Phoenix", stateCode: "AZ", stateName: "Arizona", latitude: 33.4484, longitude: -112.074 },
  { zipCode: "80201", city: "Denver", stateCode: "CO", stateName: "Colorado", latitude: 39.7392, longitude: -104.9903 },
  { zipCode: "19101", city: "Philadelphia", stateCode: "PA", stateName: "Pennsylvania", latitude: 39.9526, longitude: -75.1652 },
  { zipCode: "43201", city: "Columbus", stateCode: "OH", stateName: "Ohio", latitude: 39.9612, longitude: -82.9988 },
  { zipCode: "28201", city: "Charlotte", stateCode: "NC", stateName: "North Carolina", latitude: 35.2271, longitude: -80.8431 },
  { zipCode: "38101", city: "Memphis", stateCode: "TN", stateName: "Tennessee", latitude: 35.1495, longitude: -90.049 },
  { zipCode: "37201", city: "Nashville", stateCode: "TN", stateName: "Tennessee", latitude: 36.1627, longitude: -86.7816 },
  { zipCode: "07101", city: "Newark", stateCode: "NJ", stateName: "New Jersey", latitude: 40.7357, longitude: -74.1724 },
  { zipCode: "89101", city: "Las Vegas", stateCode: "NV", stateName: "Nevada", latitude: 36.1699, longitude: -115.1398 },
  { zipCode: "97201", city: "Portland", stateCode: "OR", stateName: "Oregon", latitude: 45.5152, longitude: -122.6784 },
  { zipCode: "48201", city: "Detroit", stateCode: "MI", stateName: "Michigan", latitude: 42.3314, longitude: -83.0458 },
  { zipCode: "55401", city: "Minneapolis", stateCode: "MN", stateName: "Minnesota", latitude: 44.9778, longitude: -93.265 },
  { zipCode: "64101", city: "Kansas City", stateCode: "MO", stateName: "Missouri", latitude: 39.0997, longitude: -94.5786 },
  { zipCode: "63101", city: "St. Louis", stateCode: "MO", stateName: "Missouri", latitude: 38.627, longitude: -90.1994 },
  { zipCode: "46201", city: "Indianapolis", stateCode: "IN", stateName: "Indiana", latitude: 39.7684, longitude: -86.1581 },
  { zipCode: "02101", city: "Boston", stateCode: "MA", stateName: "Massachusetts", latitude: 42.3601, longitude: -71.0589 },
  { zipCode: "21201", city: "Baltimore", stateCode: "MD", stateName: "Maryland", latitude: 39.2904, longitude: -76.6122 },
  { zipCode: "23501", city: "Norfolk", stateCode: "VA", stateName: "Virginia", latitude: 36.8508, longitude: -76.2859 },
  { zipCode: "70112", city: "New Orleans", stateCode: "LA", stateName: "Louisiana", latitude: 29.9511, longitude: -90.0715 },
  { zipCode: "29401", city: "Charleston", stateCode: "SC", stateName: "South Carolina", latitude: 32.7765, longitude: -79.9311 },
  { zipCode: "84101", city: "Salt Lake City", stateCode: "UT", stateName: "Utah", latitude: 40.7608, longitude: -111.891 },
  { zipCode: "67201", city: "Wichita", stateCode: "KS", stateName: "Kansas", latitude: 37.6872, longitude: -97.3301 },
  { zipCode: "73101", city: "Oklahoma City", stateCode: "OK", stateName: "Oklahoma", latitude: 35.4676, longitude: -97.5164 },
];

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

export interface AddressCatalog {
  getCountries: () => CountryOptionItem[];
  resolveCountry: (input?: unknown) => CountryOptionItem | null;
  getStates: (countryInput?: unknown) => StateOptionItem[];
  resolveState: (countryInput?: unknown, stateInput?: unknown) => StateOptionItem | null;
  getCities: (countryInput?: unknown, stateInput?: unknown, limit?: number) => CityOptionItem[];
  resolveCity: (
    countryInput?: unknown,
    stateInput?: unknown,
    cityInput?: unknown,
  ) => CityOptionItem | null;
  getPostalCodes: (filter?: {
    countryInput?: unknown;
    stateInput?: unknown;
    cityInput?: unknown;
  }) => PostalCodeEntry[];
  resolvePostalCode: (zipInput?: unknown, countryInput?: unknown) => PostalCodeEntry | null;
}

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

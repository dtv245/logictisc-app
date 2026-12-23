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

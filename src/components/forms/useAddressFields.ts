import { Form } from "antd";
import { useEffect, useMemo, useState } from "react";

import { loadAddressCatalog, normalizeLocationText } from "@/utils/geo/addressCatalog";
import { coordinateFieldNames, fillCoordinates } from "@/utils/forms/coordinateFields";
import type { AddressCatalog } from "@/types/address/addressCatalog.types";
import { isUsableCoordinate } from "@/utils/geo/routeEstimate";

export interface SelectOption {
  value: string;
  label: string;
  searchText: string;
}

interface UseAddressFieldsOptions {
  coordinatePrefix: string | undefined;
  includeCoordinates: boolean;
  prefix: string;
}

/** Danh mục địa chỉ, các lựa chọn phụ thuộc nhau và tự điền tọa độ. */
export const useAddressFields = ({
  coordinatePrefix,
  includeCoordinates,
  prefix,
}: UseAddressFieldsOptions) => {
  const form = Form.useFormInstance();
  const [catalog, setCatalog] = useState<AddressCatalog | null>(null);
  const [typingField, setTypingField] = useState<"country" | "state" | "city" | "zip" | null>(null);

  const line1Name = `${prefix}Line1`;
  const line2Name = `${prefix}Line2`;
  const cityName = `${prefix}City`;
  const stateName = `${prefix}State`;
  const zipCodeName = `${prefix}ZipCode`;
  const countryName = `${prefix}Country`;

  const [latName, lngName] =
    coordinatePrefix === undefined ? [] : coordinateFieldNames(coordinatePrefix);

  const countryValue = Form.useWatch(countryName, form) as string | undefined;
  const stateValue = Form.useWatch(stateName, form) as string | undefined;
  const cityValue = Form.useWatch(cityName, form) as string | undefined;

  useEffect(() => {
    let active = true;
    void loadAddressCatalog().then((loaded) => {
      if (!active) return;
      setCatalog(loaded);
      // Thống nhất danh sách quốc gia: đọc được cả mã 2 chữ cũ ("VN") lẫn tên ("Việt Nam").
      if (form && !form.isFieldTouched(countryName)) {
        const current = form.getFieldValue(countryName);
        if (typeof current === "string" && current.trim()) {
          const resolved = loaded.resolveCountry(current);
          if (resolved && resolved.value !== current) {
            form.setFieldValue(countryName, resolved.value);
          }
        }
      }
    });
    return () => {
      active = false;
    };
  }, [countryName, form]);

  const countryOptions = useMemo<SelectOption[]>(() => {
    if (!catalog) return [];
    return catalog.getCountries().map((country) => ({
      value: country.value,
      label: `${country.flag ? `${country.flag} ` : ""}${country.displayName}`,
      searchText: normalizeLocationText(
        `${country.value} ${country.name} ${country.displayName} ${country.isoCode}`,
      ),
    }));
  }, [catalog]);

  const stateOptions = useMemo<SelectOption[]>(() => {
    if (!catalog) return [];
    return catalog.getStates(countryValue).map((state) => ({
      value: state.name,
      label: state.countryCode === "US" ? `${state.name} (${state.isoCode})` : state.name,
      searchText: normalizeLocationText(`${state.name} ${state.isoCode}`),
    }));
  }, [catalog, countryValue]);

  const cityOptions = useMemo<SelectOption[]>(() => {
    if (!catalog) return [];
    const seen = new Set<string>();
    const options: SelectOption[] = [];
    for (const city of catalog.getCities(countryValue, stateValue, 300)) {
      const dedupeKey = `${normalizeLocationText(city.name)}|${city.stateCode}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      const showStateSuffix = !stateValue;
      options.push({
        value: city.name,
        label: showStateSuffix ? `${city.name} (${city.stateName})` : city.name,
        searchText: normalizeLocationText(`${city.name} ${city.stateName} ${city.stateCode}`),
      });
    }
    return options;
  }, [catalog, countryValue, stateValue]);

  const zipOptions = useMemo<SelectOption[]>(() => {
    if (!catalog) return [];
    return catalog
      .getPostalCodes({
        countryInput: countryValue,
        stateInput: stateValue,
        cityInput: cityValue,
      })
      .map((entry) => ({
        value: entry.zipCode,
        label: `${entry.zipCode} — ${entry.city}${entry.city !== entry.stateName ? `, ${entry.stateName}` : ""}`,
        searchText: normalizeLocationText(
          `${entry.zipCode} ${entry.city} ${entry.stateName} ${entry.stateCode} ${entry.countryName}`,
        ),
      }));
  }, [catalog, cityValue, countryValue, stateValue]);

  const applyAutoCoordinates = (latitude?: number, longitude?: number) => {
    if (!form || !includeCoordinates || !latName || !lngName) return;
    if (latitude === undefined || longitude === undefined) return;
    if (!isUsableCoordinate({ latitude, longitude })) return;
    if (form.isFieldTouched(latName) || form.isFieldTouched(lngName)) return;

    fillCoordinates(form, [latName, lngName], { latitude, longitude });
  };

  const handleCountrySelect = (selectedCountry: string) => {
    if (!form || !catalog) return;
    const resolvedCountry = catalog.resolveCountry(selectedCountry);
    if (!resolvedCountry) return;

    const updates: Record<string, unknown> = {};
    const currentState = form.getFieldValue(stateName);
    if (currentState) {
      const stateMatches = catalog.resolveState(resolvedCountry.isoCode, currentState);
      if (!stateMatches) {
        updates[stateName] = undefined;
        updates[cityName] = undefined;
        updates[zipCodeName] = undefined;
      }
    }
    const currentZip = form.getFieldValue(zipCodeName);
    if (currentZip) {
      const resolvedZip = catalog.resolvePostalCode(currentZip);
      if (resolvedZip && resolvedZip.countryCode !== resolvedCountry.isoCode) {
        updates[zipCodeName] = undefined;
      }
    }
    if (Object.keys(updates).length > 0) {
      form.setFieldsValue(updates);
    }
  };

  const handleStateSelect = (selectedState: string) => {
    if (!form || !catalog) return;
    const state = catalog.resolveState(countryValue, selectedState);
    if (!state) return;

    const country = catalog.resolveCountry(state.countryCode);
    const updates: Record<string, unknown> = {};

    if (country && normalizeLocationText(countryValue) !== normalizeLocationText(country.value)) {
      updates[countryName] = country.value;
    }

    const currentCity = form.getFieldValue(cityName);
    if (currentCity) {
      const cityMatches = catalog.resolveCity(state.countryCode, state.isoCode, currentCity);
      if (!cityMatches) {
        updates[cityName] = undefined;
      }
    }

    const stateZips = catalog.getPostalCodes({
      countryInput: state.countryCode,
      stateInput: state.isoCode,
    });
    const currentZip = form.getFieldValue(zipCodeName);
    const currentZipStillValid =
      currentZip &&
      stateZips.some((item) => normalizeLocationText(item.zipCode) === normalizeLocationText(currentZip));
    if (!currentZipStillValid) {
      updates[zipCodeName] = stateZips[0]?.zipCode ?? undefined;
    }

    if (Object.keys(updates).length > 0) {
      form.setFieldsValue(updates);
    }
    applyAutoCoordinates(state.latitude, state.longitude);
  };

  const handleCitySelect = (selectedCity: string) => {
    if (!form || !catalog) return;
    const city = catalog.resolveCity(countryValue, stateValue, selectedCity);
    if (!city) return;

    const updates: Record<string, unknown> = {};
    if (normalizeLocationText(countryValue) !== normalizeLocationText(city.countryName)) {
      updates[countryName] = city.countryName;
    }
    if (normalizeLocationText(stateValue) !== normalizeLocationText(city.stateName)) {
      updates[stateName] = city.stateName;
    }

    const cityZips = catalog.getPostalCodes({
      countryInput: city.countryCode,
      stateInput: city.stateCode,
      cityInput: city.name,
    });
    const currentZip = form.getFieldValue(zipCodeName);
    const currentZipValid =
      currentZip &&
      cityZips.some((item) => normalizeLocationText(item.zipCode) === normalizeLocationText(currentZip));
    if (!currentZipValid && cityZips[0]?.zipCode) {
      updates[zipCodeName] = cityZips[0].zipCode;
    }

    if (Object.keys(updates).length > 0) {
      form.setFieldsValue(updates);
    }
    applyAutoCoordinates(city.latitude, city.longitude);
  };

  const handleZipSelect = (selectedZip: string) => {
    if (!form || !catalog) return;
    const entry = catalog.resolvePostalCode(selectedZip, countryValue);
    if (!entry) return;

    form.setFieldsValue({
      [countryName]: entry.countryName,
      [stateName]: entry.stateName,
      [cityName]: entry.city,
    });
    applyAutoCoordinates(entry.latitude, entry.longitude);
  };

  return {
    cityName,
    cityOptions,
    countryName,
    countryOptions,
    handleCitySelect,
    handleCountrySelect,
    handleStateSelect,
    handleZipSelect,
    latName,
    line1Name,
    line2Name,
    lngName,
    setTypingField,
    stateName,
    stateOptions,
    typingField,
    zipCodeName,
    zipOptions,
  };
};

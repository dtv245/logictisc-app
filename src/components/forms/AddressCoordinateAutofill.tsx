import { Form, type FormInstance } from "antd";
import { useEffect, useRef } from "react";

import { buildAddressQueryCandidates, geocodeAddressCoordinates } from "@/api/loads/geocode.api";
import { useDebouncedSearch } from "@/hooks/ui/useDebouncedSearch";
import { loadAddressCatalog } from "@/utils/geo/addressCatalog";
import { coordinateFieldNames, fillCoordinates } from "@/utils/forms/coordinateFields";
import { isUsableCoordinate } from "@/utils/geo/routeEstimate";

export interface AddressCoordinateAutofillProps {
  addressPrefix: string;
  coordinatePrefix: string;
  form: FormInstance;
}

/**
 * Tự động tra cứu tọa độ GPS khi người dùng nhập địa chỉ.
 *
 * Hai lớp phân giải để luôn tính được đường đi ngay khi nhập 2 địa chỉ:
 * 1. Tra cứu tức thì (offline, 0ms) từ danh mục `country-state-city` / mã bưu chính khi chọn hoặc gõ tỉnh/thành phố/ZIP.
 * 2. Tinh chỉnh chính xác đến cấp đường/số nhà bằng Photon OpenStreetMap API (debounce 600ms).
 *
 * Quy tắc an toàn:
 * - Không ghi đè nếu người dùng đã tự sửa trường tọa độ (`isFieldTouched`).
 * - Chỉ chạy khi người dùng đã chạm vào địa chỉ (tránh tự sửa dữ liệu khi vừa mở form Edit).
 */
export function AddressCoordinateAutofill({
  addressPrefix,
  coordinatePrefix,
  form,
}: AddressCoordinateAutofillProps) {
  const line1Field = `${addressPrefix}Line1`;
  const cityField = `${addressPrefix}City`;
  const stateField = `${addressPrefix}State`;
  const zipCodeField = `${addressPrefix}ZipCode`;
  const countryField = `${addressPrefix}Country`;
  const [latField, lngField] = coordinateFieldNames(coordinatePrefix);

  const line1 = Form.useWatch(line1Field, form);
  const city = Form.useWatch(cityField, form);
  const state = Form.useWatch(stateField, form);
  const zipCode = Form.useWatch(zipCodeField, form);
  const country = Form.useWatch(countryField, form);

  const candidates = buildAddressQueryCandidates({ line1, city, state, zipCode, country });
  const rawKey = candidates[0] ?? "";
  const debouncedKey = useDebouncedSearch(rawKey, 600);
  const lastAppliedPhotonKeyRef = useRef("");
  const lastAppliedCatalogKeyRef = useRef("");

  // Lớp 1 (tức thì, không debounce): phân giải ngay tọa độ từ danh mục địa lý nội bộ
  useEffect(() => {
    const catalogKey = `${String(country ?? "")}|${String(state ?? "")}|${String(city ?? "")}|${String(zipCode ?? "")}`;
    if (!city && !state && !zipCode) return;
    if (lastAppliedCatalogKeyRef.current === catalogKey) return;

    const userTouchedAddress =
      form.isFieldTouched(line1Field) ||
      form.isFieldTouched(cityField) ||
      form.isFieldTouched(stateField) ||
      form.isFieldTouched(zipCodeField);
    if (!userTouchedAddress) return;
    if (form.isFieldTouched(latField) || form.isFieldTouched(lngField)) return;

    let cancelled = false;
    void loadAddressCatalog().then((catalog) => {
      // Danh mục nạp chậm hơn lần tìm chi tiết thì giữ tọa độ chi tiết.
      if (cancelled || (rawKey && lastAppliedPhotonKeyRef.current === rawKey)) return;
      if (form.isFieldTouched(latField) || form.isFieldTouched(lngField)) return;

      const resolvedZip = catalog.resolvePostalCode(zipCode, country);
      const resolvedCity = catalog.resolveCity(country, state, city);
      const resolvedState = catalog.resolveState(country, state);

      const fallbackLat = resolvedCity?.latitude ?? resolvedZip?.latitude ?? resolvedState?.latitude;
      const fallbackLng =
        resolvedCity?.longitude ?? resolvedZip?.longitude ?? resolvedState?.longitude;

      if (
        fallbackLat !== undefined &&
        fallbackLng !== undefined &&
        isUsableCoordinate({ latitude: fallbackLat, longitude: fallbackLng })
      ) {
        lastAppliedCatalogKeyRef.current = catalogKey;
        fillCoordinates(form, [latField, lngField], { latitude: fallbackLat, longitude: fallbackLng });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    city,
    cityField,
    country,
    form,
    latField,
    line1Field,
    lngField,
    rawKey,
    state,
    stateField,
    zipCode,
    zipCodeField,
  ]);

  // Lớp 2 (debounce 600ms): tinh chỉnh tọa độ chi tiết đến số nhà / tên đường qua Photon OpenStreetMap
  useEffect(() => {
    if (!debouncedKey || debouncedKey !== rawKey) return;
    if (lastAppliedPhotonKeyRef.current === debouncedKey) return;

    const userTouchedAddress =
      form.isFieldTouched(line1Field) ||
      form.isFieldTouched(cityField) ||
      form.isFieldTouched(stateField) ||
      form.isFieldTouched(zipCodeField);
    if (!userTouchedAddress) return;

    if (form.isFieldTouched(latField) || form.isFieldTouched(lngField)) return;

    const controller = new AbortController();
    void geocodeAddressCoordinates(
      { line1, city, state, zipCode, country },
      { signal: controller.signal },
    ).then((coordinate) => {
      if (!coordinate || controller.signal.aborted) return;
      if (form.isFieldTouched(latField) || form.isFieldTouched(lngField)) return;

      lastAppliedPhotonKeyRef.current = debouncedKey;
      fillCoordinates(form, [latField, lngField], coordinate);
    });

    return () => {
      controller.abort();
    };
  }, [
    city,
    cityField,
    country,
    debouncedKey,
    form,
    latField,
    line1,
    line1Field,
    lngField,
    rawKey,
    state,
    stateField,
    zipCode,
    zipCodeField,
  ]);

  return null;
}

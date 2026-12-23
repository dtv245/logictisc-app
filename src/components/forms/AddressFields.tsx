import {
  AutoComplete,
  Col,
  Collapse,
  DatePicker,
  Form,
  type FormItemProps,
  Input,
  InputNumber,
  Row,
} from "antd";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { TerminalSelect } from "@/components/terminals/TerminalSelect";
import { loadAddressCatalog, normalizeLocationText } from "@/utils/addressCatalog";
import type { AddressCatalog } from "@/types/address/addressCatalog.types";
import { isUsableCoordinate } from "@/utils/routeEstimate";

export interface AddressFieldsProps {
  /**
   * Tiền tố cho các field địa chỉ, ví dụ "originAddress" hoặc "destinationAddress".
   * Sẽ sinh ra: [prefix]Line1, [prefix]Line2, [prefix]City, [prefix]State, [prefix]ZipCode, [prefix]Country
   */
  prefix: string;
  required?: boolean;
  /** Tiền tố cho tọa độ GPS, ví dụ "originLocation" hoặc "destinationLocation" */
  coordinatePrefix?: string;
  includeCoordinates?: boolean;
  /** Bắt buộc nhập tọa độ GPS thủ công. Mặc định `false` (tự động geocode từ địa chỉ hoặc tùy chọn). */
  coordinatesRequired?: boolean;
  /** Cho phép chọn Terminal trung chuyển gắn kèm */
  includeTerminal?: boolean;
  terminalName?: string;
  terminalLabel?: ReactNode;
  /** Cho phép chọn ngày đón/giao hàng cùng khối địa chỉ */
  dateFieldName?: string;
  dateLabel?: ReactNode;
  dateRequired?: boolean;
  /** Rule nghiệp vụ bổ sung cho ô ngày (ví dụ giờ giao phải sau giờ lấy). */
  dateRules?: FormItemProps["rules"];
  /** Field khác cần theo dõi để validate lại ô ngày. */
  dateDependencies?: FormItemProps["dependencies"];
  /** Hiện lối tắt tạo bến bãi mới dưới ô chọn Terminal. */
  terminalAllowCreate?: boolean;
}

interface SelectOption {
  value: string;
  label: string;
  searchText: string;
}

const filterLocationOption = (inputValue: string, option?: SelectOption): boolean => {
  if (!option) return false;
  const needle = normalizeLocationText(inputValue);
  if (!needle) return true;
  return option.searchText.includes(needle);
};

/**
 * AddressFields — Khối trường địa chỉ tái sử dụng cho Lấy hàng (Origin),
 * Giao hàng (Destination), Khách hàng, Trạm trung chuyển.
 *
 * Hỗ trợ chọn lọc chéo (cascading select) giữa Quốc gia ↔ Bang/Tỉnh ↔ Thành phố ↔ Mã bưu chính
 * bằng thư viện `country-state-city` và tự động điền tọa độ GPS tương ứng khi chọn địa phương.
 */
export const AddressFields = ({
  prefix,
  required = true,
  coordinatePrefix,
  includeCoordinates = true,
  coordinatesRequired = false,
  includeTerminal = false,
  terminalName,
  terminalLabel = "Trạm trung chuyển (Terminal)",
  dateFieldName,
  dateLabel = "Ngày thực hiện",
  dateRequired = false,
  dateRules,
  dateDependencies,
  terminalAllowCreate = false,
}: AddressFieldsProps) => {
  const form = Form.useFormInstance();
  const [catalog, setCatalog] = useState<AddressCatalog | null>(null);
  const [typingField, setTypingField] = useState<"country" | "state" | "city" | "zip" | null>(null);

  const line1Name = `${prefix}Line1`;
  const line2Name = `${prefix}Line2`;
  const cityName = `${prefix}City`;
  const stateName = `${prefix}State`;
  const zipCodeName = `${prefix}ZipCode`;
  const countryName = `${prefix}Country`;

  const latName = coordinatePrefix ? `${coordinatePrefix}Latitude` : undefined;
  const lngName = coordinatePrefix ? `${coordinatePrefix}Longitude` : undefined;

  const countryValue = Form.useWatch(countryName, form) as string | undefined;
  const stateValue = Form.useWatch(stateName, form) as string | undefined;
  const cityValue = Form.useWatch(cityName, form) as string | undefined;

  useEffect(() => {
    let active = true;
    void loadAddressCatalog().then((loaded) => {
      if (active) setCatalog(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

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

    form.setFieldsValue({
      [latName]: latitude,
      [lngName]: longitude,
    });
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

  return (
    <Row gutter={[24, 0]}>
      {/* Hàng 1: Địa chỉ dòng 1 (chiếm cả hàng) */}
      <Col span={24}>
        <Form.Item
          label="Địa chỉ dòng 1"
          name={line1Name}
          rules={required ? [{ required: true, whitespace: true, message: "Vui lòng nhập địa chỉ" }] : undefined}
          extra="Số nhà, tên đường"
        >
          <Input placeholder="Ví dụ: 123 Main Street" />
        </Form.Item>
      </Col>

      {/* Hàng 2: Địa chỉ dòng 2 (tùy chọn) */}
      <Col span={24}>
        <Form.Item label="Địa chỉ dòng 2" name={line2Name} extra="Tòa nhà, tầng, căn hộ (nếu có)">
          <Input placeholder="Ví dụ: Suite 400 / Building B" />
        </Form.Item>
      </Col>

      {/* Hàng 3: Quốc gia ↔ Bang/Tỉnh ↔ Thành phố ↔ Mã bưu chính (lọc chéo nhau) */}
      <Col xs={24} sm={12} md={8}>
        <Form.Item
          label="Quốc gia"
          name={countryName}
          rules={required ? [{ required: true, whitespace: true, message: "Vui lòng nhập quốc gia" }] : undefined}
        >
          <AutoComplete
            allowClear
            filterOption={typingField === "country" ? filterLocationOption : false}
            onBlur={() => setTypingField(null)}
            onOpenChange={(open) => {
              if (!open) setTypingField(null);
            }}
            onSearch={() => setTypingField("country")}
            onSelect={(val) => {
              setTypingField(null);
              handleCountrySelect(val);
            }}
            options={countryOptions}
          >
            <Input placeholder="Ví dụ: USA" />
          </AutoComplete>
        </Form.Item>
      </Col>

      <Col xs={24} sm={12} md={8}>
        <Form.Item
          label="Bang / Tỉnh"
          name={stateName}
          rules={required ? [{ required: true, whitespace: true, message: "Vui lòng nhập bang/tỉnh" }] : undefined}
        >
          <AutoComplete
            allowClear
            filterOption={typingField === "state" ? filterLocationOption : false}
            onBlur={() => setTypingField(null)}
            onOpenChange={(open) => {
              if (!open) setTypingField(null);
            }}
            onSearch={() => setTypingField("state")}
            onSelect={(val) => {
              setTypingField(null);
              handleStateSelect(val);
            }}
            options={stateOptions}
          >
            <Input placeholder="Ví dụ: TX" />
          </AutoComplete>
        </Form.Item>
      </Col>

      <Col xs={24} sm={12} md={8}>
        <Form.Item
          label="Thành phố"
          name={cityName}
          rules={required ? [{ required: true, whitespace: true, message: "Vui lòng nhập thành phố" }] : undefined}
        >
          <AutoComplete
            allowClear
            filterOption={typingField === "city" ? filterLocationOption : false}
            onBlur={() => setTypingField(null)}
            onOpenChange={(open) => {
              if (!open) setTypingField(null);
            }}
            onSearch={() => setTypingField("city")}
            onSelect={(val) => {
              setTypingField(null);
              handleCitySelect(val);
            }}
            options={cityOptions}
          >
            <Input placeholder="Ví dụ: Dallas" />
          </AutoComplete>
        </Form.Item>
      </Col>

      <Col xs={24} sm={12} md={8}>
        <Form.Item
          label="Mã bưu chính (ZIP)"
          name={zipCodeName}
          rules={required ? [{ required: true, whitespace: true, message: "Vui lòng nhập mã bưu chính" }] : undefined}
        >
          <AutoComplete
            allowClear
            filterOption={typingField === "zip" ? filterLocationOption : false}
            onBlur={() => setTypingField(null)}
            onOpenChange={(open) => {
              if (!open) setTypingField(null);
            }}
            onSearch={() => setTypingField("zip")}
            onSelect={(val) => {
              setTypingField(null);
              handleZipSelect(val);
            }}
            options={zipOptions}
          >
            <Input placeholder="Ví dụ: 75001" />
          </AutoComplete>
        </Form.Item>
      </Col>

      {/* Ngày đi kèm (Lấy hàng / Giao hàng) */}
      {dateFieldName && (
        <Col xs={24} sm={12} md={8}>
          <Form.Item
            label={dateLabel}
            name={dateFieldName}
            dependencies={dateDependencies}
            rules={[
              ...(dateRequired ? [{ required: true, message: `Vui lòng chọn ${String(dateLabel)}` }] : []),
              ...(dateRules ?? []),
            ]}
          >
            <DatePicker showTime style={{ width: "100%" }} placeholder="Chọn ngày & giờ" />
          </Form.Item>
        </Col>
      )}

      {/* Terminal gắn kèm */}
      {includeTerminal && terminalName && (
        <Col xs={24} sm={12} md={8}>
          <Form.Item label={terminalLabel} name={terminalName}>
            <TerminalSelect
              allowCreate={terminalAllowCreate}
              placeholder="Chọn trạm trung chuyển (nếu có)"
            />
          </Form.Item>
        </Col>
      )}

      {/* Tọa độ GPS thu gọn (Kỹ thuật/Hệ thống) */}
      {includeCoordinates && latName && lngName && (
        <Col span={24} style={{ marginTop: 8, marginBottom: 16 }}>
          <Collapse
            ghost
            size="small"
            items={[
              {
                key: "coordinates",
                forceRender: true,
                label: (
                  <span style={{ color: "#666", fontSize: 13 }}>
                    ▸ Tọa độ GPS (Vĩ độ / Kinh độ - tùy chọn, tự điền theo địa chỉ)
                  </span>
                ),
                children: (
                  <Row gutter={[16, 0]}>
                    <Col xs={24} sm={12}>
                      <Form.Item
                        label="Vĩ độ (Latitude)"
                        name={latName}
                        rules={
                          coordinatesRequired
                            ? [{ required: true, message: "Vui lòng nhập vĩ độ" }]
                            : undefined
                        }
                      >
                        <InputNumber
                          style={{ width: "100%" }}
                          min={-90}
                          max={90}
                          precision={6}
                          placeholder="0.000000"
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12}>
                      <Form.Item
                        label="Kinh độ (Longitude)"
                        name={lngName}
                        rules={
                          coordinatesRequired
                            ? [{ required: true, message: "Vui lòng nhập kinh độ" }]
                            : undefined
                        }
                      >
                        <InputNumber
                          style={{ width: "100%" }}
                          min={-180}
                          max={180}
                          precision={6}
                          placeholder="0.000000"
                        />
                      </Form.Item>
                    </Col>
                  </Row>
                ),
              },
            ]}
          />
        </Col>
      )}
    </Row>
  );
};

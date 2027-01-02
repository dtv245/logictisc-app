import { AutoComplete, Col, Collapse, Form, type FormInstance, Input, InputNumber, Row } from "antd";
import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";

import { useAddressFields, type SelectOption } from "@/components/forms/useAddressFields";
import { numberRangeRule } from "@/utils/forms/fieldValidators";
import { normalizeLocationText } from "@/utils/geo/addressCatalog";

export interface AddressFieldsProps {
  /**
   * Tiền tố cho các field địa chỉ, ví dụ "originAddress" hoặc "destinationAddress".
   * Sẽ sinh ra: [prefix]Line1, [prefix]Line2, [prefix]City, [prefix]State, [prefix]ZipCode, [prefix]Country
   */
  prefix: string;
  required?: boolean;
  /** Tiền tố cho tọa độ GPS, ví dụ "originLocation"; để rỗng thì dùng "latitude" và "longitude". */
  coordinatePrefix?: string;
  includeCoordinates?: boolean;
  /** Bắt buộc nhập tọa độ GPS thủ công. Mặc định `false` (tự động geocode từ địa chỉ hoặc tùy chọn). */
  coordinatesRequired?: boolean;
}

const filterLocationOption = (inputValue: string, option?: SelectOption): boolean => {
  if (!option) return false;
  const needle = normalizeLocationText(inputValue);
  if (!needle) return true;
  return option.searchText.includes(needle);
};

/** Tab chỉ rời sang ô kế tiếp, không để rc-select tự chọn gợi ý đầu tiên đè lên chữ đã gõ (L-10). */
const keepTypedValueOnTab = (event: KeyboardEvent) => {
  if (event.key === "Tab") event.stopPropagation();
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
}: AddressFieldsProps) => {
  const { t } = useTranslation();
  const {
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
  } = useAddressFields({ coordinatePrefix, includeCoordinates, prefix });
  const [coordinatesOpen, setCoordinatesOpen] = useState(false);

  // Đọc cả hai ô từ form chứ không dùng `value` của rule: tọa độ có thể vừa được tự điền
  // lúc đang bấm Lưu, khi đó `value` còn trống và lần gửi bị bỏ mà không thấy lỗi.
  const checkCoordinate = (message: string, field: string, otherField: string) =>
    ({ getFieldValue }: Pick<FormInstance, "getFieldValue">) => ({
      validator: async () => {
        const hasValue = (name: string) => typeof getFieldValue(name) === "number";
        if (hasValue(field) || !(coordinatesRequired || hasValue(otherField))) return;
        // Ô này nằm trong khối thu gọn: mở ra để người dùng thấy lỗi.
        setCoordinatesOpen(true);
        throw new Error(message);
      },
    });

  return (
    <Row gutter={[16, 0]}>
      {/* Hàng 1: Địa chỉ dòng 1 (chiếm cả hàng) */}
      <Col span={24}>
        <Form.Item
          label={t("addressFields.line1")}
          name={line1Name}
          rules={required ? [{ required: true, whitespace: true, message: t("addressFields.line1Required") }] : undefined}
          extra={t("addressFields.line1Hint")}
        >
          <Input placeholder={t("addressFields.line1Placeholder")} />
        </Form.Item>
      </Col>

      {/* Hàng 2: Địa chỉ dòng 2 (tùy chọn) */}
      <Col span={24}>
        <Form.Item label={t("addressFields.line2")} name={line2Name} extra={t("addressFields.line2Hint")}>
          <Input placeholder={t("addressFields.line2Placeholder")} />
        </Form.Item>
      </Col>

      {/* Hàng 3: Quốc gia ↔ Tỉnh ↔ Thành phố ↔ Mã bưu chính (lọc chéo nhau) */}
      <Col xs={24} sm={12} md={8}>
        <Form.Item
          label={t("addressFields.country")}
          name={countryName}
          rules={required ? [{ required: true, whitespace: true, message: t("addressFields.countryRequired") }] : undefined}
        >
          <AutoComplete
            allowClear
            defaultActiveFirstOption={false}
            filterOption={typingField === "country" ? filterLocationOption : false}
            onInputKeyDown={keepTypedValueOnTab}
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
            <Input placeholder={t("addressFields.countryPlaceholder")} />
          </AutoComplete>
        </Form.Item>
      </Col>

      <Col xs={24} sm={12} md={8}>
        <Form.Item
          label={t("addressFields.state")}
          name={stateName}
          rules={required ? [{ required: true, whitespace: true, message: t("addressFields.stateRequired") }] : undefined}
        >
          <AutoComplete
            allowClear
            defaultActiveFirstOption={false}
            filterOption={typingField === "state" ? filterLocationOption : false}
            onInputKeyDown={keepTypedValueOnTab}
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
            <Input placeholder={t("addressFields.statePlaceholder")} />
          </AutoComplete>
        </Form.Item>
      </Col>

      <Col xs={24} sm={12} md={8}>
        <Form.Item
          label={t("addressFields.city")}
          name={cityName}
          rules={required ? [{ required: true, whitespace: true, message: t("addressFields.cityRequired") }] : undefined}
        >
          <AutoComplete
            allowClear
            defaultActiveFirstOption={false}
            filterOption={typingField === "city" ? filterLocationOption : false}
            onInputKeyDown={keepTypedValueOnTab}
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
            <Input placeholder={t("addressFields.cityPlaceholder")} />
          </AutoComplete>
        </Form.Item>
      </Col>

      <Col xs={24} sm={12} md={8}>
        <Form.Item
          label={t("addressFields.zip")}
          name={zipCodeName}
          rules={required ? [{ required: true, whitespace: true, message: t("addressFields.zipRequired") }] : undefined}
        >
          <AutoComplete
            allowClear
            defaultActiveFirstOption={false}
            filterOption={typingField === "zip" ? filterLocationOption : false}
            onInputKeyDown={keepTypedValueOnTab}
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
            <Input placeholder={t("addressFields.zipPlaceholder")} />
          </AutoComplete>
        </Form.Item>
      </Col>

      {/* Tọa độ GPS tự điền theo địa chỉ, chỉ mở ra khi cần sửa */}
      {includeCoordinates && latName && lngName && (
        <Col span={24} style={{ marginTop: 8, marginBottom: 16 }}>
          <Collapse
            activeKey={coordinatesOpen ? ["coordinates"] : []}
            ghost
            items={[
              {
                key: "coordinates",
                forceRender: true,
                label: t("addressFields.coordinates"),
                children: (
                  <Row gutter={[16, 0]}>
                    <Col xs={24} sm={12}>
                      <Form.Item
                        dependencies={[lngName]}
                        label={t("addressFields.latitude")}
                        name={latName}
                        required={coordinatesRequired}
                        rules={[
                          checkCoordinate(t("addressFields.latitudeRequired"), latName, lngName),
                          numberRangeRule({ max: 90, message: t("forms.validation.range", { max: 90, min: -90 }), min: -90 }),
                        ]}
                      >
                        <InputNumber
                          changeOnBlur={false}
                          placeholder={t("addressFields.latitudePlaceholder")}
                          precision={6}
                          style={{ width: "100%" }}
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12}>
                      <Form.Item
                        dependencies={[latName]}
                        label={t("addressFields.longitude")}
                        name={lngName}
                        required={coordinatesRequired}
                        rules={[
                          checkCoordinate(t("addressFields.longitudeRequired"), lngName, latName),
                          numberRangeRule({ max: 180, message: t("forms.validation.range", { max: 180, min: -180 }), min: -180 }),
                        ]}
                      >
                        <InputNumber
                          changeOnBlur={false}
                          placeholder={t("addressFields.longitudePlaceholder")}
                          precision={6}
                          style={{ width: "100%" }}
                        />
                      </Form.Item>
                    </Col>
                  </Row>
                ),
              },
            ]}
            onChange={(keys) => setCoordinatesOpen(keys.length > 0)}
            size="small"
          />
        </Col>
      )}
    </Row>
  );
};

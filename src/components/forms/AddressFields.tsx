import {
  AutoComplete,
  Col,
  Collapse,
  DatePicker,
  Form,
  type FormInstance,
  type FormItemProps,
  Input,
  InputNumber,
  Row,
} from "antd";
import { useState, type ReactNode } from "react";

import { useAddressFields, type SelectOption } from "@/components/forms/useAddressFields";
import { normalizeLocationText } from "@/utils/addressCatalog";
import { DATE_TIME_DISPLAY_FORMAT, isoDateFieldProps } from "@/utils/forms/dateField";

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
  /** Cho phép chọn ngày đón/giao hàng cùng khối địa chỉ */
  dateFieldName?: string;
  dateLabel?: ReactNode;
  dateRequired?: boolean;
  /** Rule nghiệp vụ bổ sung cho ô ngày (ví dụ giờ giao phải sau giờ lấy). */
  dateRules?: FormItemProps["rules"];
  /** Field khác cần theo dõi để validate lại ô ngày. */
  dateDependencies?: FormItemProps["dependencies"];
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
  dateFieldName,
  dateLabel = "Ngày thực hiện",
  dateRequired = false,
  dateRules,
  dateDependencies,
}: AddressFieldsProps) => {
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
  const checkCoordinate = (label: string, field: string, otherField: string) =>
    ({ getFieldValue }: Pick<FormInstance, "getFieldValue">) => ({
      validator: async () => {
        const hasValue = (name: string) => typeof getFieldValue(name) === "number";
        if (hasValue(field) || !(coordinatesRequired || hasValue(otherField))) return;
        // Ô này nằm trong khối thu gọn: mở ra để người dùng thấy lỗi.
        setCoordinatesOpen(true);
        throw new Error(`Vui lòng nhập ${label}`);
      },
    });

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
          <Input placeholder="Ví dụ: 12 Nguyễn Huệ" />
        </Form.Item>
      </Col>

      {/* Hàng 2: Địa chỉ dòng 2 (tùy chọn) */}
      <Col span={24}>
        <Form.Item label="Địa chỉ dòng 2" name={line2Name} extra="Tòa nhà, tầng, căn hộ (nếu có)">
          <Input placeholder="Ví dụ: Tòa nhà A, tầng 4" />
        </Form.Item>
      </Col>

      {/* Hàng 3: Quốc gia ↔ Tỉnh ↔ Thành phố ↔ Mã bưu chính (lọc chéo nhau) */}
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
            <Input placeholder="Ví dụ: Việt Nam" />
          </AutoComplete>
        </Form.Item>
      </Col>

      <Col xs={24} sm={12} md={8}>
        <Form.Item
          label="Tỉnh / Bang"
          name={stateName}
          rules={required ? [{ required: true, whitespace: true, message: "Vui lòng nhập tỉnh / bang" }] : undefined}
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
            <Input placeholder="Ví dụ: Hồ Chí Minh" />
          </AutoComplete>
        </Form.Item>
      </Col>

      <Col xs={24} sm={12} md={8}>
        <Form.Item
          label="Thành phố / Quận huyện"
          name={cityName}
          rules={required ? [{ required: true, whitespace: true, message: "Vui lòng nhập thành phố / quận huyện" }] : undefined}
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
            <Input placeholder="Ví dụ: Quận 1" />
          </AutoComplete>
        </Form.Item>
      </Col>

      <Col xs={24} sm={12} md={8}>
        <Form.Item
          label="Mã bưu chính"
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
            <Input placeholder="Ví dụ: 700000" />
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
            {...isoDateFieldProps}
            rules={[
              ...(dateRequired ? [{ required: true, message: `Vui lòng chọn ${String(dateLabel)}` }] : []),
              ...(dateRules ?? []),
            ]}
          >
            <DatePicker
              format={DATE_TIME_DISPLAY_FORMAT}
              placeholder="Chọn ngày & giờ"
              showTime={{ format: "HH:mm" }}
              style={{ width: "100%" }}
            />
          </Form.Item>
        </Col>
      )}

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
                label: "Tọa độ GPS (tự điền theo địa chỉ, có thể sửa)",
                children: (
                  <Row gutter={[24, 0]}>
                    <Col xs={24} sm={12}>
                      <Form.Item
                        dependencies={[lngName]}
                        label="Vĩ độ"
                        name={latName}
                        required={coordinatesRequired}
                        rules={[checkCoordinate("vĩ độ", latName, lngName)]}
                      >
                        <InputNumber
                          max={90}
                          min={-90}
                          placeholder="Ví dụ: 10.776889"
                          precision={6}
                          style={{ width: "100%" }}
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} sm={12}>
                      <Form.Item
                        dependencies={[latName]}
                        label="Kinh độ"
                        name={lngName}
                        required={coordinatesRequired}
                        rules={[checkCoordinate("kinh độ", lngName, latName)]}
                      >
                        <InputNumber
                          max={180}
                          min={-180}
                          placeholder="Ví dụ: 106.700806"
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

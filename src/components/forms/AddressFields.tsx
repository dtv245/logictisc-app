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
import type { ReactNode } from "react";

import { TerminalSelect } from "@/components/terminals/TerminalSelect";
import { normalizeLocationText } from "@/utils/addressCatalog";
import { useAddressFields, type SelectOption } from "@/components/forms/useAddressFields";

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

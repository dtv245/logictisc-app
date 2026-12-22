/**
 * Các nhóm trường của form Load. LoadForm ghép chúng thành wizard 3 bước (trang tạo)
 * hoặc một trang liền (popup / sửa). Mỗi nhóm khai báo danh sách field để wizard
 * chỉ validate đúng bước hiện tại.
 */
import { Col, Collapse, Form, type FormInstance, type FormItemProps, Input, InputNumber, Row, Select, Switch } from "antd";
import { useState } from "react";

import { EntityPicker } from "@/components/forms/EntityPicker";
import { CustomerQuickCreateLink } from "@/components/customers/CustomerQuickCreateLink";
import { AddressFields } from "@/components/forms/AddressFields";
import { FormSection } from "@/components/forms/FormSection";
import { LoadItemsFields } from "@/components/loads/LoadItemsFields";
import { AddressCoordinateAutofill } from "@/components/loads/form/AddressCoordinateAutofill";
import { CustomerRouteSuggestion } from "@/components/loads/form/CustomerRouteSuggestion";
import { LoadCustomerCard } from "@/components/loads/LoadCustomerCard";
import { TerminalAddressAutofill } from "@/components/loads/form/TerminalAddressAutofill";
import { TerminalSelect } from "@/components/terminals/TerminalSelect";
import { validateDeliveryAfterPickup } from "@/utils/loads/loadSchedule";


export function LoadGeneralSection({ form }: { form: FormInstance }) {
  const [customerPickerKey, setCustomerPickerKey] = useState(0);
  const loadNumber = Form.useWatch("number", form);
  const customerId = Form.useWatch("customerId", form);
  return (
    <FormSection id="general" title="Khách hàng" description="Chọn khách hàng đã có; thông tin liên hệ được lấy tự động">
      <Row gutter={[24, 0]}>
        <Col xs={24} md={12}>
          <Form.Item label="Mã đơn hàng (Load)">
            <Input disabled placeholder="Hệ thống tự sinh sau khi lưu" value={loadNumber ? `#${loadNumber}` : undefined} />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item label="Tên đơn hàng" name="name" rules={[{ required: true, whitespace: true, message: "Vui lòng nhập tên đơn hàng" }]}>
            <Input placeholder="Ví dụ: Lô điện tử TP.HCM → Hà Nội" />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item label="Khách hàng" name="customerId" rules={[{ required: true, message: "Vui lòng chọn khách hàng" }]}>
            <EntityPicker
              key={customerPickerKey}
              resource="customers"
              placeholder="Tìm và chọn khách hàng"
              labelFormat={(r) => r.name || String(r.id)}
            />
          </Form.Item>
          <CustomerQuickCreateLink
            onCreated={(customer) => {
              if (!customer.id) return;
              form.setFieldValue("customerId", customer.id);
              setCustomerPickerKey((current) => current + 1);
            }}
          />
        </Col>
        <Col span={24}>
          <LoadCustomerCard customerId={customerId} />
        </Col>
        {/* BIZ-01: không chọn trạng thái tùy ý; chuyển trạng thái đi qua lệnh nghiệp vụ. */}
        <Form.Item name="status" hidden>
          <Input />
        </Form.Item>
        <Col span={24}>
          <Form.Item label="Ghi chú đơn hàng" name="notes" rules={[{ max: 2000, message: "Tối đa 2000 ký tự" }]}>
            <Input.TextArea rows={3} placeholder="Yêu cầu giao nhận, lưu ý xếp dỡ…" />
          </Form.Item>
        </Col>
      </Row>
      <CustomerRouteSuggestion form={form} />
    </FormSection>
  );
}

interface StopSectionProps {
  form: FormInstance;
  kind: "pickup" | "delivery";
  standalone: boolean;
}

export function LoadStopSection({ form, kind, standalone }: StopSectionProps) {
  const isPickup = kind === "pickup";
  const address = isPickup ? "originAddress" : "destinationAddress";
  const location = isPickup ? "originLocation" : "destinationLocation";
  const terminal = isPickup ? "originTerminalId" : "destinationTerminalId";
  const deliveryDateRules: FormItemProps["rules"] = [
    {
      validator: async (_rule, value) => {
        const message = validateDeliveryAfterPickup(form.getFieldValue("requestedPickupDate"), value);
        if (message) throw new Error(message);
      },
    },
  ];
  return (
    <FormSection
      id={isPickup ? "pickup" : "delivery"}
      title={isPickup ? "Điểm lấy hàng" : "Điểm giao hàng"}
      description={
        isPickup
          ? "Chọn kho/bến có sẵn hoặc nhập địa chỉ; tọa độ GPS được điền tự động"
          : "Ngày giao không được trước ngày lấy hàng"
      }
    >
      {standalone && (
        <Form.Item
          label={isPickup ? "Kho/bến lấy hàng có sẵn (tùy chọn)" : "Kho/bến giao hàng có sẵn (tùy chọn)"}
          name={terminal}
          extra="Chọn để tự điền địa chỉ và tọa độ. Vẫn sửa được sau khi điền."
        >
          <TerminalSelect allowCreate placeholder="Tìm theo tên hoặc mã kho/bến" />
        </Form.Item>
      )}
      <AddressFields
        prefix={address}
        coordinatePrefix={location}
        includeCoordinates
        coordinatesRequired={standalone}
        includeTerminal={!standalone}
        terminalName={terminal}
        terminalLabel={isPickup ? "Trạm xuất phát" : "Trạm đích"}
        terminalAllowCreate
        dateFieldName={isPickup ? "requestedPickupDate" : "requestedDeliveryDate"}
        dateLabel={isPickup ? "Thời gian lấy hàng" : "Thời gian giao hàng"}
        dateRequired={isPickup}
        dateRules={isPickup ? undefined : deliveryDateRules}
        dateDependencies={isPickup ? undefined : ["requestedPickupDate"]}
      />
      <TerminalAddressAutofill addressPrefix={address} coordinatePrefix={location} form={form} terminalField={terminal} />
      <AddressCoordinateAutofill addressPrefix={address} coordinatePrefix={location} form={form} />
    </FormSection>
  );
}

export function LoadCargoSection({ form, showItems = false }: { form: FormInstance; showItems?: boolean }) {
  const isHazmat = Form.useWatch("isHazmat", form);
  const weightKg = Form.useWatch("weightKg", form) as number | null | undefined;
  const volumeM3 = Form.useWatch("volumeM3", form) as number | null | undefined;
  const positive = (label: string) => [{ type: "number" as const, min: 0.001, message: `${label} phải lớn hơn 0` }];
  return (
    <FormSection id="cargo-safety" title="Hàng hóa" description="Trọng lượng, thể tích và yêu cầu vận chuyển đặc biệt">
      <Row gutter={[24, 0]}>
        <Col xs={24} md={12}>
          <Form.Item label="Tổng trọng lượng (kg)" name="weightKg" rules={positive("Trọng lượng")} extra="Để trống nếu chưa xác định">
            <InputNumber min={0.001} precision={2} style={{ width: "100%" }} placeholder="Ví dụ: 12500" />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item label="Tổng thể tích (m³)" name="volumeM3" rules={positive("Thể tích")} extra="Để trống nếu chưa xác định">
            <InputNumber min={0.001} precision={3} style={{ width: "100%" }} placeholder="Ví dụ: 33" />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item
            label="Hàng nguy hiểm"
            name="isHazmat"
            valuePropName="checked"
            extra="Bật nếu lô hàng chứa chất dễ cháy, độc hại, ăn mòn… thuộc danh mục hàng nguy hiểm"
          >
            <Switch checkedChildren="Có" unCheckedChildren="Không" />
          </Form.Item>
        </Col>
        {isHazmat && (
          <>
            <Col xs={24} md={12}>
              <Form.Item
                label="Loại hàng nguy hiểm (Hazmat Class)"
                name="hazmatClass"
                rules={[{ required: true, whitespace: true, message: "Vui lòng nhập loại hàng nguy hiểm" }]}
              >
                <Input placeholder="Ví dụ: Class 3" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label="Mã UN"
                name="unNumber"
                rules={[
                  { required: true, whitespace: true, message: "Vui lòng nhập mã UN" },
                  { pattern: /^(UN)?\d{4}$/i, message: "Mã UN gồm 4 chữ số, ví dụ UN1203" },
                ]}
              >
                <Input placeholder="Ví dụ: UN1203" maxLength={16} />
              </Form.Item>
            </Col>
          </>
        )}
        {showItems && (
          <Col span={24}>
            <Collapse
              ghost
              items={[
                {
                  key: "items",
                  forceRender: true,
                  label: "Chi tiết từng dòng hàng (tùy chọn)",
                  children: <LoadItemsFields name="items" loadWeightKg={weightKg ?? null} loadVolumeM3={volumeM3 ?? null} />,
                },
              ]}
            />
          </Col>
        )}
      </Row>
    </FormSection>
  );
}

export function LoadAssignmentSection() {
  return (
    <Collapse
      ghost
      items={[
        {
          key: "assignment",
          forceRender: true,
          label: "Phân công & tham chiếu ngoài (tùy chọn)",
          children: (
            <Row gutter={[24, 0]}>
              <Col xs={24} md={12}>
                <Form.Item label="Xe phân công" name="assignedTruckId">
                  <EntityPicker
                    resource="trucks"
                    placeholder="Chọn xe"
                    labelFormat={(r) => (r.number ? `${r.number} (${r.licensePlate ?? "Xe"})` : String(r.id))}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Điều phối viên" name="assignedDispatcherId">
                  <EntityPicker
                    resource="employees"
                    placeholder="Chọn điều phối viên"
                    labelFormat={(r) => r.name ?? (`${r.firstName ?? ""} ${r.lastName ?? ""}`.trim() || String(r.id))}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Container gắn kèm" name="containerId" extra="Backend chưa có API danh sách container.">
                  <Select disabled placeholder="Chưa khả dụng" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Nguồn đơn hàng" name="source">
                  <Input placeholder="MANUAL, EDI…" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Nhà cung cấp nguồn ngoài" name="externalSourceProvider">
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Mã đơn ở hệ thống ngoài" name="externalSourceId" rules={[{ max: 100 }]}>
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Mã tham chiếu broker" name="externalBrokerReference" rules={[{ max: 100 }]}>
                  <Input />
                </Form.Item>
              </Col>
            </Row>
          ),
        },
      ]}
    />
  );
}

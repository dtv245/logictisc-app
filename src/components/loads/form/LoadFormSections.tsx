/**
 * Các nhóm trường của form Load. LoadForm ghép chúng thành wizard 3 bước (trang tạo)
 * hoặc một trang liền (popup / sửa). Mỗi nhóm khai báo danh sách field để wizard
 * chỉ validate đúng bước hiện tại.
 */
import { Col, Collapse, Form, type FormInstance, type FormItemProps, Input, Row, Select, Switch, Typography } from "antd";
import { useState } from "react";

import { EntityPicker } from "@/components/forms/EntityPicker";
import { CustomerQuickCreateLink } from "@/components/customers/CustomerQuickCreateLink";
import { AddressFields } from "@/components/forms/AddressFields";
import { FormSection } from "@/components/forms/FormSection";
import { NumberInput } from "@/components/forms/NumberInput";
import { LoadItemsFields } from "@/components/loads/LoadItemsFields";
import { AddressCoordinateAutofill } from "@/components/forms/AddressCoordinateAutofill";
import { CustomerRouteSuggestion } from "@/components/loads/form/CustomerRouteSuggestion";
import { LOAD_SOURCE_OPTIONS } from "@/components/loads/form/loadFormConfig";
import { LoadCustomerCard } from "@/components/loads/LoadCustomerCard";
import { TerminalAddressAutofill } from "@/components/loads/form/TerminalAddressAutofill";
import { TerminalSelect } from "@/components/terminals/TerminalSelect";
import { validateDeliveryAfterPickup } from "@/utils/loads/loadSchedule";


export function LoadGeneralSection({ form, isEdit = false }: { form: FormInstance; isEdit?: boolean }) {
  const [customerPickerKey, setCustomerPickerKey] = useState(0);
  const loadNumber = Form.useWatch("number", { form, preserve: true }) as number | undefined;
  const customerId = Form.useWatch("customerId", form);
  return (
    <FormSection id="general" title="Khách hàng" description="Chọn khách hàng đã có; thông tin liên hệ được lấy tự động">
      <Row gutter={[24, 0]}>
        <Col xs={24} md={12}>
          <Form.Item label="Mã đơn hàng">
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
      {!isEdit && <CustomerRouteSuggestion form={form} />}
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
      <Form.Item
        label={isPickup ? "Kho/bến lấy hàng có sẵn (tùy chọn)" : "Kho/bến giao hàng có sẵn (tùy chọn)"}
        name={terminal}
        extra="Chọn để tự điền địa chỉ và tọa độ. Vẫn sửa được sau khi điền."
      >
        <TerminalSelect allowCreate placeholder="Tìm theo tên hoặc mã kho/bến" />
      </Form.Item>
      <AddressFields
        prefix={address}
        coordinatePrefix={location}
        includeCoordinates
        coordinatesRequired={standalone}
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
          <Form.Item label="Tổng trọng lượng" name="weightKg" rules={positive("Trọng lượng")} extra="Để trống nếu chưa xác định">
            <NumberInput min={0.01} placeholder="Ví dụ: 12.500" precision={2} unit="kg" />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item label="Tổng thể tích" name="volumeM3" rules={positive("Thể tích")} extra="Để trống nếu chưa xác định">
            <NumberInput min={0.001} placeholder="Ví dụ: 33" precision={3} unit="m³" />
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
                label="Loại hàng nguy hiểm"
                name="hazmatClass"
                rules={[{ required: true, whitespace: true, message: "Vui lòng nhập loại hàng nguy hiểm" }]}
              >
                <Input placeholder="Ví dụ: 3 (chất lỏng dễ cháy)" />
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
          label: "Điều phối viên & nguồn đơn (tùy chọn)",
          children: (
            <Row gutter={[24, 0]}>
              <Col span={24}>
                <Typography.Paragraph type="secondary">
                  Xe được gán khi đưa đơn vào chuyến, không chọn ở đây.
                </Typography.Paragraph>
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
                <Form.Item
                  label="Nguồn đơn hàng"
                  name="source"
                  rules={[{ required: true, message: "Vui lòng chọn nguồn đơn hàng" }]}
                >
                  <Select options={LOAD_SOURCE_OPTIONS} placeholder="Chọn nguồn đơn hàng" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Hệ thống gửi đơn" name="externalSourceProvider">
                  <Input placeholder="Ví dụ: Cổng đặt hàng của khách" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Mã đơn ở hệ thống đó" name="externalSourceId" rules={[{ max: 100, message: "Tối đa 100 ký tự" }]}>
                  <Input placeholder="Ví dụ: PO-2026-0148" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Mã tham chiếu của môi giới" name="externalBrokerReference" rules={[{ max: 100, message: "Tối đa 100 ký tự" }]}>
                  <Input placeholder="Ví dụ: MG-7781" />
                </Form.Item>
              </Col>
            </Row>
          ),
        },
      ]}
    />
  );
}

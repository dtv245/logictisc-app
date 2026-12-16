import {
  Anchor,
  Button,
  Col,
  Collapse,
  Flex,
  Form,
  type FormInstance,
  type FormItemProps,
  type FormProps,
  Input,
  InputNumber,
  type InputNumberProps,
  Row,
  Select,
  Space,
  Switch,
  Tag,
  type ButtonProps,
} from "antd";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { EntityPicker } from "@/components/EntityPicker";
import { AddressCoordinateAutofill } from "@/components/loads/AddressCoordinateAutofill";
import { LoadRoutePricingPanel } from "@/components/loads/LoadRoutePricingPanel";
import { CustomerQuickCreateLink } from "@/features/customers/components/CustomerQuickCreateLink";
import { CustomerRouteSuggestion } from "@/features/loads/components/CustomerRouteSuggestion";
import { LoadSummaryPanel } from "@/features/loads/components/LoadSummaryPanel";
import { TerminalAddressAutofill } from "@/features/loads/components/TerminalAddressAutofill";
import { TerminalSelect } from "@/features/terminals/components/TerminalSelect";
import {
  formatEstimatedDistance,
  METERS_PER_MILE,
  resolvePricingCurrency,
} from "@/utils/loadPricing";
import { validateDeliveryAfterPickup } from "@/utils/loadSchedule";
import { AddressFields } from "@/forms/AddressFields";
import { FormFooterBar } from "@/forms/FormFooterBar";
import { FormSection } from "@/forms/FormSection";

export interface LoadFormProps {
  form: FormInstance;
  formId?: string;
  initialValues?: Record<string, unknown>;
  onFinish?: (values: Record<string, unknown>) => void;
  onFinishFailed?: FormProps["onFinishFailed"];
  saveButtonProps?: ButtonProps;
  isEdit?: boolean;
  isModal?: boolean;
  onCancel?: () => void;
  /** Hành động phụ ở góc trái footer (Lưu & tạo tiếp, Lưu & điều xe…). */
  footerActions?: ReactNode;
}

const LOAD_STATUS_OPTIONS = [
  { label: "Bản nháp (Draft)", value: "draft" },
  { label: "Đã gán xe (Assigned)", value: "ASSIGNED" },
  { label: "Đã phân công (Dispatched)", value: "dispatched" },
  { label: "Đã lấy hàng (Picked Up)", value: "picked_up" },
  { label: "Đã giao hàng (Delivered)", value: "delivered" },
  { label: "Đã hủy (Cancelled)", value: "cancelled" },
];

/**
 * Bọc `InputNumber` trong `Space.Compact` nhưng vẫn chuyển tiếp đầy đủ props
 * (`value`, `onChange`, `onBlur`, `id`…) từ `Form.Item` trực tiếp xuống `InputNumber`.
 */
const UnitInputNumber = ({
  unit,
  style,
  ...props
}: InputNumberProps & { unit: string }) => (
  <Space.Compact style={{ width: "100%" }}>
    <InputNumber {...props} style={{ width: "100%", ...style }} />
    <span className="ant-input-group-addon">{unit}</span>
  </Space.Compact>
);

/**
 * LoadForm — Form quản lý thông tin đơn hàng (~40 trường) tuân thủ bộ quy tắc:
 * 1. Nhóm theo cách người dùng nghĩ (Thông tin chung, Lấy hàng, Giao hàng, Hàng hóa, Cước & xe, Tham chiếu).
 * 2. Ô phụ thuộc (Hazmat) chỉ hiện khi bật switch.
 * 3. Mục lục Anchor bám sát bên phải giúp điều hướng tức thì.
 * 4. Tái sử dụng AddressFields cho cả 2 đầu lấy/giao.
 * 5. Thanh thao tác dính đáy (Sticky Footer).
 */
export const LoadForm = ({
  form,
  formId,
  initialValues,
  onFinish,
  onFinishFailed,
  saveButtonProps,
  isEdit = false,
  isModal = false,
  onCancel,
  footerActions,
}: LoadFormProps) => {
  const { t } = useTranslation();
  const isHazmat = Form.useWatch("isHazmat", form);
  const loadNumber = Form.useWatch("number", form);
  const distanceValue = Form.useWatch("distance", form);
  const rawCurrency = Form.useWatch("deliveryCostCurrency", form);
  const deliveryCostCurrency = resolvePricingCurrency(rawCurrency);
  const [customerPickerKey, setCustomerPickerKey] = useState(0);
  const [manualPricingOverride, setManualPricingOverride] = useState(false);
  const isStandaloneCreate = !isEdit && !isModal;

  const numericDistanceMiles = Number(distanceValue);
  const distanceKmExtra =
    Number.isFinite(numericDistanceMiles) && numericDistanceMiles > 0
      ? `≈ ${formatEstimatedDistance(Math.round(numericDistanceMiles * METERS_PER_MILE))} (tự điền theo tuyến đường)`
      : "Tự động điền khi nhập 2 địa chỉ lấy/giao hàng";

  const deliveryDateRules: FormItemProps["rules"] = [
    {
      validator: async (_rule, value) => {
        const message = validateDeliveryAfterPickup(
          form.getFieldValue("requestedPickupDate"),
          value,
        );
        if (message) throw new Error(message);
      },
    },
  ];

  const defaultValues = {
    isInProximity: false,
    deliveryCostCurrency: "USD",
    isHazmat: false,
    status: "draft",
    type: "STANDARD",
    source: "MANUAL",
    deliveryCostAmount: 0,
    originAddressCountry: "USA",
    destinationAddressCountry: "USA",
    ...initialValues,
  };

  const anchorItems = [
    { key: "general", href: "#general", title: "1. Thông tin chung" },
    { key: "pickup", href: "#pickup", title: "2. Điểm lấy hàng" },
    { key: "delivery", href: "#delivery", title: "3. Điểm giao hàng" },
    { key: "cargo-safety", href: "#cargo-safety", title: "4. Hàng hóa & an toàn" },
    { key: "charges-assignment", href: "#charges-assignment", title: "5. Cước & phân công" },
    { key: "external-reference", href: "#external-reference", title: "6. Tham chiếu ngoài" },
  ];

  return (
    <Form
      form={form}
      id={formId}
      layout="vertical"
      validateTrigger="onBlur"
      scrollToFirstError
      initialValues={defaultValues}
      onFinish={onFinish}
      onFinishFailed={onFinishFailed}
    >
      {/* Các trường kỹ thuật ẩn */}
      <Form.Item name="isInProximity" hidden>
        <Input />
      </Form.Item>
      <Form.Item name="deliveryCostCurrency" hidden>
        <Input />
      </Form.Item>
      <Form.Item name="expectedVersion" hidden>
        <Input />
      </Form.Item>

      <Row gutter={[24, 0]}>
        {!isModal && (
          <Col xs={24} lg={0}>
            <nav
              aria-label="Điều hướng biểu mẫu"
              style={{
                marginBottom: 16,
                padding: 16,
                background: "#fff",
                border: "1px solid #f0f0f0",
                borderRadius: 8,
              }}
            >
              <label
                htmlFor="load-form-section-navigation"
                style={{ display: "block", fontWeight: 600, marginBottom: 8 }}
              >
                Chuyển nhanh đến nhóm thông tin
              </label>
              <Select
                id="load-form-section-navigation"
                aria-label="Chọn nhóm thông tin"
                placeholder="Chọn một nhóm"
                options={anchorItems.map(({ key, title }) => ({ value: key, label: title }))}
                onChange={(sectionId: string) => {
                  const section = document.getElementById(sectionId);
                  if (!section) return;

                  const reduceMotion = window.matchMedia(
                    "(prefers-reduced-motion: reduce)",
                  ).matches;
                  section.scrollIntoView({
                    behavior: reduceMotion ? "auto" : "smooth",
                    block: "start",
                  });
                  window.history.replaceState(null, "", `#${sectionId}`);
                }}
                style={{ width: "100%" }}
              />
            </nav>
          </Col>
        )}

        {/* Vùng nội dung form chính */}
        <Col xs={24} lg={isModal ? 24 : 18} xl={isModal ? 24 : 19}>
          {/* Section 1: Thông tin chung */}
          <FormSection
            id="general"
            title="Thông tin chung"
            description="Tên đơn hàng, khách hàng đối tác và phân loại nghiệp vụ"
          >
            <Row gutter={[24, 0]}>
              <Col xs={24} md={12}>
                <Form.Item label="Mã đơn hàng (Load)">
                  <Input
                    disabled
                    placeholder="Hệ thống tự sinh sau khi lưu"
                    value={loadNumber ? `#${loadNumber}` : undefined}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  label="Tên đơn hàng"
                  name="name"
                  rules={[{ required: true, message: "Vui lòng nhập tên đơn hàng" }]}
                >
                  <Input placeholder="Ví dụ: Đơn chuyển hàng điện tử Dallas → Austin" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  label="Khách hàng"
                  name="customerId"
                  rules={[{ required: true, message: "Vui lòng chọn khách hàng" }]}
                >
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
              <Col xs={24} md={12}>
                <Form.Item
                  label="Trạng thái đơn hàng"
                  name="status"
                  rules={[{ required: true, message: "Vui lòng chọn trạng thái" }]}
                >
                  <Select options={LOAD_STATUS_OPTIONS} placeholder="Chọn trạng thái" />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item label="Ghi chú đơn hàng" name="notes">
                  <Input.TextArea
                    rows={3}
                    placeholder="Nhập ghi chú yêu cầu giao nhận, lưu ý hàng hóa..."
                  />
                </Form.Item>
              </Col>
            </Row>
            <CustomerRouteSuggestion form={form} />
          </FormSection>

          {/* Section 2: Điểm lấy hàng */}
          <FormSection
            id="pickup"
            title="Điểm lấy hàng (Origin)"
            description="Địa chỉ nơi nhận hàng, trạm xuất phát và ngày hẹn lấy hàng"
          >
            {isStandaloneCreate && (
              <Form.Item
                label="Chọn trạm lấy hàng có sẵn (tùy chọn)"
                name="originTerminalId"
                extra="Chọn trạm để tự điền địa chỉ và tọa độ GPS bên dưới. Bạn vẫn có thể chỉnh sửa các trường sau khi điền."
              >
                <TerminalSelect
                  allowCreate
                  placeholder="Tìm trạm lấy hàng theo tên hoặc mã"
                />
              </Form.Item>
            )}
            <AddressFields
              prefix="originAddress"
              coordinatePrefix="originLocation"
              includeCoordinates={true}
              includeTerminal={!isStandaloneCreate}
              terminalName="originTerminalId"
              terminalLabel="Trạm xuất phát"
              terminalAllowCreate={true}
              dateFieldName="requestedPickupDate"
              dateLabel="Ngày hẹn lấy hàng"
            />
            <TerminalAddressAutofill
              addressPrefix="originAddress"
              coordinatePrefix="originLocation"
              form={form}
              terminalField="originTerminalId"
            />
            <AddressCoordinateAutofill
              addressPrefix="originAddress"
              coordinatePrefix="originLocation"
              form={form}
            />
          </FormSection>

          {/* Section 3: Điểm giao hàng */}
          <FormSection
            id="delivery"
            title="Điểm giao hàng (Destination)"
            description="Địa chỉ nơi giao hàng, trạm đích và ngày hẹn giao hàng"
          >
            {isStandaloneCreate && (
              <Form.Item
                label="Chọn trạm giao hàng có sẵn (tùy chọn)"
                name="destinationTerminalId"
                extra="Chọn trạm để tự điền địa chỉ và tọa độ GPS bên dưới. Bạn vẫn có thể chỉnh sửa các trường sau khi điền."
              >
                <TerminalSelect
                  allowCreate
                  placeholder="Tìm trạm giao hàng theo tên hoặc mã"
                />
              </Form.Item>
            )}
            <AddressFields
              prefix="destinationAddress"
              coordinatePrefix="destinationLocation"
              includeCoordinates={true}
              includeTerminal={!isStandaloneCreate}
              terminalName="destinationTerminalId"
              terminalLabel="Trạm đích"
              terminalAllowCreate={true}
              dateFieldName="requestedDeliveryDate"
              dateLabel="Ngày hẹn giao hàng"
              dateRules={deliveryDateRules}
              dateDependencies={["requestedPickupDate"]}
            />
            <TerminalAddressAutofill
              addressPrefix="destinationAddress"
              coordinatePrefix="destinationLocation"
              form={form}
              terminalField="destinationTerminalId"
            />
            <AddressCoordinateAutofill
              addressPrefix="destinationAddress"
              coordinatePrefix="destinationLocation"
              form={form}
            />
          </FormSection>

          {/* Section 4: Hàng hóa & an toàn */}
          <FormSection
            id="cargo-safety"
            title="Hàng hóa & an toàn"
            description="Quy chuẩn an toàn, hàng hóa nguy hiểm (Hazmat) và quy cách container"
          >
            <Row gutter={[24, 0]}>
              <Col span={24}>
                <Form.Item
                  label="Hàng nguy hiểm (Hazmat)"
                  name="isHazmat"
                  valuePropName="checked"
                  extra="Bật nếu đơn hàng chứa chất độc hại, dễ cháy hoặc hàng hóa thuộc phân loại nguy hiểm"
                >
                  <Switch checkedChildren="Có" unCheckedChildren="Không" />
                </Form.Item>
              </Col>
              {isHazmat && (
                <>
                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Phân loại nguy hiểm (Hazmat Class)"
                      name="hazmatClass"
                      rules={[{ required: true, message: "Vui lòng nhập phân loại nguy hiểm" }]}
                      extra="Ví dụ: Class 3 (Chất lỏng dễ cháy), Class 8 (Chất ăn mòn)"
                    >
                      <Input placeholder="Ví dụ: Class 3" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item
                      label="Mã số nhận diện UN (UN Number)"
                      name="unNumber"
                      rules={[{ required: true, message: "Vui lòng nhập mã UN" }]}
                      extra="Mã định danh 4 chữ số do Liên Hợp Quốc cấp"
                    >
                      <Input placeholder="Ví dụ: UN1203" />
                    </Form.Item>
                  </Col>
                </>
              )}
              <Col xs={24} md={12}>
                <Form.Item
                  label="Trọng lượng hàng"
                  name="weightLbs"
                  rules={[
                    { type: "number", min: 0.01, message: "Trọng lượng phải lớn hơn 0" },
                  ]}
                  extra="Để trống nếu chưa xác định"
                >
                  <UnitInputNumber
                    unit="lbs"
                    min={0.01}
                    precision={2}
                    placeholder="Tùy chọn"
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  label="Thể tích hàng"
                  name="volumeCuft"
                  rules={[
                    { type: "number", min: 0.01, message: "Thể tích phải lớn hơn 0" },
                  ]}
                  extra="Để trống nếu chưa xác định"
                >
                  <UnitInputNumber
                    unit="ft³"
                    min={0.01}
                    precision={2}
                    placeholder="Tùy chọn"
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  label="Container gắn kèm"
                  name="containerId"
                  extra="Backend chưa cung cấp API danh sách container cho biểu mẫu. Hãy để trống mục này."
                >
                  <Select disabled placeholder="Danh sách container chưa khả dụng" />
                </Form.Item>
              </Col>
            </Row>
          </FormSection>

          {/* Section 5: Cước & phân công */}
          <FormSection
            id="charges-assignment"
            title="Cước phí & phân công"
            description="Cự ly và giá cước tự động tính từ 2 địa chỉ & gói dịch vụ; chỉ mở sửa tay khi cần thỏa thuận riêng"
          >
            <LoadRoutePricingPanel
              form={form}
              isEdit={isEdit}
              manualOverride={manualPricingOverride}
              onToggleManualOverride={setManualPricingOverride}
            />
            <Row gutter={[24, 0]}>
              <Col xs={24} sm={12} md={8}>
                <Form.Item
                  label={
                    <Flex align="center" gap={6}>
                      <span>Cước phí vận chuyển</span>
                      <Tag color={manualPricingOverride ? "orange" : "blue"} style={{ marginInlineEnd: 0 }}>
                        {manualPricingOverride ? "Nhập tay" : "Tự động tính"}
                      </Tag>
                    </Flex>
                  }
                  name="deliveryCostAmount"
                  rules={[{ required: true, message: "Vui lòng nhập cước phí" }]}
                  extra={
                    manualPricingOverride ? (
                      <Button
                        size="small"
                        style={{ padding: 0, height: "auto" }}
                        type="link"
                        onClick={() => setManualPricingOverride(false)}
                      >
                        Quay lại tự động tính từ tuyến đường
                      </Button>
                    ) : (
                      <span>
                        Tự động tính theo tuyến đường & gói dịch vụ.{" "}
                        <Button
                          size="small"
                          style={{ padding: 0, height: "auto" }}
                          type="link"
                          onClick={() => setManualPricingOverride(true)}
                        >
                          Sửa tay
                        </Button>
                      </span>
                    )
                  }
                >
                  <UnitInputNumber
                    unit={deliveryCostCurrency}
                    min={0}
                    precision={deliveryCostCurrency === "VND" ? 0 : 2}
                    placeholder="0.00"
                    readOnly={!manualPricingOverride}
                    style={!manualPricingOverride ? { backgroundColor: "#f5f7fa" } : undefined}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12} md={8}>
                <Form.Item
                  label={
                    <Flex align="center" gap={6}>
                      <span>Cự ly vận chuyển</span>
                      <Tag color={manualPricingOverride ? "orange" : "blue"} style={{ marginInlineEnd: 0 }}>
                        {manualPricingOverride ? "Nhập tay" : "Tự động tính"}
                      </Tag>
                    </Flex>
                  }
                  name="distance"
                  rules={[
                    { required: true, message: "Vui lòng nhập khoảng cách" },
                    { type: "number", min: 0.1, message: "Khoảng cách phải lớn hơn 0" },
                  ]}
                  extra={distanceKmExtra}
                >
                  <UnitInputNumber
                    unit="mi"
                    min={0}
                    precision={1}
                    placeholder="0.0"
                    readOnly={!manualPricingOverride}
                    style={!manualPricingOverride ? { backgroundColor: "#f5f7fa" } : undefined}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12} md={8}>
                <Form.Item label="Xe phân công" name="assignedTruckId">
                  <EntityPicker
                    resource="trucks"
                    placeholder="Chọn xe"
                    labelFormat={(r) => (r.number ? `${r.number} (${r.licensePlate ?? "Xe"})` : String(r.id))}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12} md={12}>
                <Form.Item label="Điều phối viên" name="assignedDispatcherId">
                  <EntityPicker
                    resource="employees"
                    placeholder="Chọn điều phối viên"
                    labelFormat={(r) =>
                      r.name ?? `${r.firstName ?? ""} ${r.lastName ?? ""}`.trim() ?? String(r.id)
                    }
                  />
                </Form.Item>
              </Col>
            </Row>
          </FormSection>

          {/* Section 6: Tham chiếu ngoài (Thu gọn) */}
          <FormSection
            id="external-reference"
            title="Tham chiếu & tích hợp ngoài"
            description="Mã liên kết nguồn ngoài, hệ thống broker hoặc đối tác tích hợp (tùy chọn)"
          >
            <Collapse
              ghost
              items={[
                {
                  key: "ext",
                  forceRender: true,
                  label: <span style={{ color: "#666" }}>▸ Mở rộng thông tin tích hợp nguồn ngoài</span>,
                  children: (
                    <Row gutter={[24, 0]}>
                      <Col xs={24} md={12}>
                        <Form.Item label="Nguồn đơn hàng" name="source">
                          <Input placeholder="Ví dụ: MANUAL, EDI, DAT, TRUCKSTOP" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={12}>
                        <Form.Item label="Nhà cung cấp nguồn ngoài" name="externalSourceProvider">
                          <Input placeholder="Ví dụ: BrokerX / Partner" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={12}>
                        <Form.Item label="Mã định danh nguồn ngoài" name="externalSourceId">
                          <Input placeholder="ID đơn hàng từ hệ thống ngoài" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={12}>
                        <Form.Item label="Mã tham chiếu broker" name="externalBrokerReference">
                          <Input placeholder="Số tham chiếu hợp đồng broker" />
                        </Form.Item>
                      </Col>
                    </Row>
                  ),
                },
              ]}
            />
          </FormSection>
        </Col>

        {/* Mục lục Anchor bên phải (cố định trên màn hình lớn) */}
        {!isModal && (
          <Col xs={0} lg={6} xl={5}>
            <div style={{ position: "sticky", top: 88 }}>
              <LoadSummaryPanel form={form} />
              <div
                style={{
                  padding: "16px",
                  background: "#fff",
                  borderRadius: 8,
                  border: "1px solid #f0f0f0",
                  boxShadow: "0 1px 2px 0 rgba(0, 0, 0, 0.03)",
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: 12, fontSize: 14 }}>
                  Mục lục biểu mẫu
                </div>
                <Anchor affix={false} offsetTop={80} items={anchorItems} />
              </div>
            </div>
          </Col>
        )}
      </Row>

      {/* Thanh thao tác dính đáy */}
      {!isModal && (
        <FormFooterBar
          extra={footerActions}
          onCancel={onCancel}
          saveButtonProps={{ ...saveButtonProps, onClick: undefined }}
          saveText={isEdit ? t("actions.save", "Cập nhật đơn hàng") : t("actions.create", "Tạo đơn hàng")}
        />
      )}
    </Form>
  );
};

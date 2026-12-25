import { Col, Form, Input, Row, Select, TimePicker } from "antd";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { AddressCoordinateAutofill } from "@/components/forms/AddressCoordinateAutofill";
import { AddressFields } from "@/components/forms/AddressFields";
import { FormFooterBar } from "@/components/forms/FormFooterBar";
import { FormSection } from "@/components/forms/FormSection";
import { TERMINAL_TYPE_OPTIONS } from "@/constants/terminals/terminal.constants";
import type { AddressCatalog } from "@/types/address/addressCatalog.types";
import type { EntityFormProps } from "@/types/crud/entityForm.types";
import type { Terminal } from "@/types/terminals/terminal.types";
import { loadAddressCatalog } from "@/utils/addressCatalog";
import {
  countryDisplayName,
  toTerminalFormValues,
  toTerminalRequest,
} from "@/utils/terminals/terminalFormValues";

const NEW_TERMINAL: Partial<Terminal> = { countryCode: "VN" };

const toUpperCase = (value: unknown) => (typeof value === "string" ? value.toUpperCase() : value);

/**
 * TerminalForm — Form cảng / bến bãi dùng chung cho popup tạo mới, trang tạo và trang sửa.
 *
 * - Quốc gia hiện theo tên và gửi lên theo mã hai chữ mà backend lưu.
 * - Tọa độ tự điền theo địa chỉ như form đơn hàng.
 */
export const TerminalForm = ({
  form,
  formId,
  initialValues,
  onFinish,
  onValuesChange,
  saveButtonProps,
  disabled,
  isEdit = false,
  isModal = false,
  onCancel,
}: EntityFormProps) => {
  const { t } = useTranslation();
  const [catalog, setCatalog] = useState<AddressCatalog | null>(null);
  const defaultValues = useMemo(
    () => toTerminalFormValues((initialValues as Partial<Terminal> | undefined) ?? NEW_TERMINAL, catalog),
    [catalog, initialValues],
  );
  const countryOptions = useMemo(
    () => catalog?.getCountries().map(({ displayName, isoCode }) => ({ label: displayName, value: isoCode })),
    [catalog],
  );

  useEffect(() => {
    let active = true;
    void loadAddressCatalog().then((loaded) => {
      if (!active) return;
      setCatalog(loaded);
      // Danh mục nạp sau khi form đã dựng: đổi mã "VN" đang hiện thành tên.
      form.setFieldValue("addressCountry", countryDisplayName(loaded, form.getFieldValue("addressCountry")));
    });
    return () => {
      active = false;
    };
  }, [form]);

  const handleFinish = async (values: Record<string, unknown>) => {
    const country = (await loadAddressCatalog()).resolveCountry(values.addressCountry);
    if (!country) {
      form.setFields([{ name: "addressCountry", errors: ["Vui lòng chọn quốc gia trong danh sách"] }]);
      form.scrollToField("addressCountry", { focus: true });
      return;
    }
    onFinish?.({ ...toTerminalRequest(values, country.isoCode) });
  };

  return (
    <Form
      disabled={disabled}
      form={form}
      id={formId}
      layout="vertical"
      validateTrigger="onBlur"
      scrollToFirstError
      initialValues={defaultValues}
      onFinish={(values: Record<string, unknown>) => void handleFinish(values)}
      onValuesChange={onValuesChange}
    >
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <FormSection
          id="general-info"
          title="Thông tin chung"
          description="Tên, phân loại và mã định danh quốc tế của cảng / bến bãi"
        >
          <Row gutter={[24, 0]}>
            <Col xs={24} md={12}>
              <Form.Item
                label="Tên cảng / bến bãi"
                name="name"
                rules={[
                  { required: true, whitespace: true, message: "Vui lòng nhập tên cảng / bến bãi" },
                  { max: 200, message: "Tên không được vượt quá 200 ký tự" },
                ]}
              >
                <Input placeholder="Ví dụ: Cảng Cát Lái" />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                label="Phân loại bến bãi"
                name="type"
                rules={[{ required: true, message: "Vui lòng chọn loại bến bãi" }]}
              >
                <Select placeholder="Chọn phân loại bến bãi" options={TERMINAL_TYPE_OPTIONS} />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                label="Mã UN/LOCODE"
                name="code"
                normalize={toUpperCase}
                rules={[
                  { required: true, message: "Vui lòng nhập mã UN/LOCODE" },
                  { pattern: /^[A-Z]{5}$/, message: "Mã UN/LOCODE phải đúng 5 chữ cái, ví dụ VNSGN" },
                ]}
                extra="Mã cảng quốc tế gồm 5 chữ cái, hai chữ đầu là mã quốc gia"
              >
                <Input maxLength={5} placeholder="Ví dụ: VNSGN" />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                label="Quốc gia đăng ký"
                name="countryCode"
                rules={[{ required: true, message: "Vui lòng chọn quốc gia đăng ký" }]}
              >
                <Select
                  loading={!catalog}
                  onChange={(code: string) => {
                    // Địa chỉ đi theo quốc gia đăng ký cho đến khi người dùng tự chọn.
                    if (form.isFieldTouched("addressCountry")) return;
                    form.setFieldValue("addressCountry", countryDisplayName(catalog, code));
                  }}
                  optionFilterProp="label"
                  options={countryOptions}
                  placeholder="Tìm và chọn quốc gia"
                  showSearch
                />
              </Form.Item>
            </Col>

            <Col span={24}>
              <Form.Item label="Ghi chú" name="notes" rules={[{ max: 2000, message: "Tối đa 2000 ký tự" }]}>
                <Input.TextArea rows={3} placeholder="Cổng nhận container, quy định giờ giấc…" />
              </Form.Item>
            </Col>
          </Row>
        </FormSection>

        <FormSection
          id="address-info"
          title="Địa chỉ bến bãi"
          description="Dùng để điều phối và dẫn đường; tọa độ được điền tự động theo địa chỉ"
        >
          <AddressFields prefix="address" coordinatePrefix="" />
          <AddressCoordinateAutofill addressPrefix="address" coordinatePrefix="" form={form} />
        </FormSection>

        <FormSection
          id="operations-info"
          title="Giờ làm việc"
          description="Khung giờ tiếp nhận phương tiện (tùy chọn)"
        >
          <Row gutter={[24, 0]}>
            <Col xs={24} md={12}>
              <Form.Item label="Giờ mở cửa" name="workingHoursOpen">
                <TimePicker format="HH:mm" minuteStep={15} placeholder="Chọn giờ" style={{ width: "100%" }} />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item label="Giờ đóng cửa" name="workingHoursClose">
                <TimePicker format="HH:mm" minuteStep={15} placeholder="Chọn giờ" style={{ width: "100%" }} />
              </Form.Item>
            </Col>
          </Row>
        </FormSection>
      </div>

      {!isModal && (
        <FormFooterBar
          onCancel={onCancel}
          saveButtonProps={saveButtonProps}
          saveText={isEdit ? t("crud.saveChanges", "Lưu thay đổi") : "Tạo bến bãi"}
        />
      )}
    </Form>
  );
};

import { Col, Form, Input, Row, Select, TimePicker } from "antd";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { AddressCoordinateAutofill } from "@/components/forms/AddressCoordinateAutofill";
import { AddressFields } from "@/components/forms/AddressFields";
import { EnumSelect } from "@/components/forms/EnumSelect";
import { allowedEnumRule } from "@/utils/forms/enumRule";
import { FormFooterBar } from "@/components/forms/FormFooterBar";
import { FormSection } from "@/components/forms/FormSection";
import type { AddressCatalog } from "@/types/address/addressCatalog.types";
import type { EntityFormProps } from "@/types/crud/entityForm.types";
import type { Terminal } from "@/types/terminals/terminal.types";
import { loadAddressCatalog } from "@/utils/geo/addressCatalog";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { TERMINAL_TYPES, terminalTypeLabel } from "@/utils/terminals/terminalDisplay";
import {
  countryDisplayName,
  toTerminalFormValues,
  toTerminalRequest,
} from "@/utils/terminals/terminalFormValues";

const NEW_TERMINAL: Partial<Terminal> = { countryCode: "VN" };

const toUpperCase = (value: unknown) => (typeof value === "string" ? value.toUpperCase() : value);

const Half = ({ children }: { children: ReactNode }) => <Col md={12} xs={24}>{children}</Col>;

/**
 * Form địa điểm, dùng chung cho hộp thêm nhanh, trang thêm và trang sửa.
 * Quốc gia hiện theo tên và gửi lên theo mã hai chữ mà backend lưu; tọa độ tự điền theo địa chỉ.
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
  const text = (key: string) => t(`terminals.form.${key}`);
  const example = (value: string) => t("terminals.form.example", { value });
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
      form.setFields([{ name: "addressCountry", errors: [t("terminals.form.addressCountryInvalid")] }]);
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
      onKeyDown={preventEnterSubmit}
      onValuesChange={onValuesChange}
    >
      <FormSection description={text("generalHint")} title={text("general")}>
        <Row gutter={[16, 0]}>
          <Half>
            <Form.Item
              label={text("name")}
              name="name"
              rules={[
                { message: text("nameRequired"), required: true, whitespace: true },
                { max: 200, message: t("terminals.form.tooLong", { max: 200 }) },
              ]}
            >
              <Input placeholder={example("Kho Cát Lái")} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item
              label={t("terminals.info.type")}
              name="type"
              rules={[
                { message: text("typeRequired"), required: true },
                allowedEnumRule(TERMINAL_TYPES, t("forms.enum.legacyValue")),
              ]}
            >
              <EnumSelect
                options={TERMINAL_TYPES.map((value) => ({ label: terminalTypeLabel(value, t), value }))}
                placeholder={text("typeHint")}
              />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item
              extra={text("codeHint")}
              label={text("code")}
              name="code"
              normalize={toUpperCase}
              rules={[
                { message: text("codeRequired"), required: true },
                { max: 5, message: text("codeMax") },
                { message: text("codeInvalid"), pattern: /^[A-Z]{5}$/ },
              ]}
            >
              <Input placeholder={example("VNSGN")} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item
              label={text("country")}
              name="countryCode"
              rules={[{ message: text("countryRequired"), required: true }]}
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
                placeholder={text("countryHint")}
                showSearch
              />
            </Form.Item>
          </Half>
          <Col span={24}>
            <Form.Item
              label={t("terminals.info.notes")}
              name="notes"
              rules={[{ max: 2000, message: t("terminals.form.tooLong", { max: 2000 }) }]}
            >
              <Input.TextArea placeholder={text("notesHint")} rows={3} />
            </Form.Item>
          </Col>
        </Row>
      </FormSection>

      <FormSection description={text("addressHint")} title={t("terminals.info.address")}>
        <AddressFields coordinatePrefix="" prefix="address" />
        <AddressCoordinateAutofill addressPrefix="address" coordinatePrefix="" form={form} />
      </FormSection>

      <FormSection description={text("hoursHint")} title={t("terminals.info.hours")}>
        <Row gutter={[16, 0]}>
          <Half>
            <Form.Item label={text("opensAt")} name="workingHoursOpen">
              <TimePicker format="HH:mm" minuteStep={15} placeholder={text("timeHint")} style={{ width: "100%" }} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item label={text("closesAt")} name="workingHoursClose">
              <TimePicker format="HH:mm" minuteStep={15} placeholder={text("timeHint")} style={{ width: "100%" }} />
            </Form.Item>
          </Half>
        </Row>
      </FormSection>

      {isModal ? null : (
        <FormFooterBar
          onCancel={onCancel}
          saveButtonProps={saveButtonProps}
          saveText={isEdit ? t("crud.saveChanges") : t("terminals.create")}
        />
      )}
    </Form>
  );
};

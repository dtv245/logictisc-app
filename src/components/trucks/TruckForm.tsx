/**
 * Form xe, dùng chung cho hộp thêm nhanh, trang thêm và trang sửa. Tải trọng nhập và gửi bằng kg.
 * Tình trạng chỉ hiện khi sửa vì xe mới luôn sẵn sàng.
 */
import { Col, Form, Input, Row, Switch } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { EntityPicker } from "@/components/forms/EntityPicker";
import { EnumSelect } from "@/components/forms/EnumSelect";
import { allowedEnumRule } from "@/utils/forms/enumRule";
import { FormFooterBar } from "@/components/forms/FormFooterBar";
import { FormSection } from "@/components/forms/FormSection";
import { NumberInput } from "@/components/forms/NumberInput";
import type { EntityFormProps } from "@/types/crud/entityForm.types";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { numberRangeRule, positiveNumberRule, vinWarningRule } from "@/utils/forms/fieldValidators";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { driverLabel } from "@/utils/forms/relationLabels";
import { TRUCK_STATUSES, TRUCK_TYPES, truckStatusLabel, truckTypeLabel } from "@/utils/trucks/truckDisplay";

/** Xe không được chở hàng nguy hiểm thì không giữ lại nhóm hàng và số biển cam cũ. */
const NO_ADR_DETAILS = {
  adrEquipmentAllowedClasses: undefined,
  adrEquipmentOrangePlateNumber: undefined,
};

const DEFAULT_VALUES = {
  adrEquipmentIsAdrCertified: false,
  isHazmatPlacarded: false,
  status: "AVAILABLE",
  type: "BOX_TRUCK",
};

const Half = ({ children }: { children: ReactNode }) => <Col md={12} xs={24}>{children}</Col>;

export const TruckForm = ({
  disabled,
  form,
  formId,
  initialValues,
  isEdit = false,
  isModal = false,
  onCancel,
  onFinish,
  onValuesChange,
  saveButtonProps,
}: EntityFormProps) => {
  const { i18n, t } = useTranslation();
  const isAdrCertified = Form.useWatch("adrEquipmentIsAdrCertified", form);
  const mainDriverId = Form.useWatch("mainDriverId", form);
  const text = (key: string) => t(`trucks.form.${key}`);
  const example = (value: string) => t("trucks.form.example", { value });

  const handleValuesChange = (changedValues: Record<string, unknown>) => {
    if ("adrEquipmentIsAdrCertified" in changedValues && !changedValues.adrEquipmentIsAdrCertified) {
      form.setFieldsValue(NO_ADR_DETAILS);
    }
    // Đọc lại từ form để bản nháp không giữ phân lớp và biển cam vừa xóa.
    onValuesChange?.(changedValues, form.getFieldsValue());
  };

  return (
    <Form
      disabled={disabled}
      form={form}
      id={formId}
      initialValues={{ ...DEFAULT_VALUES, ...initialValues }}
      layout="vertical"
      onFinish={(values: Record<string, unknown>) =>
        onFinish?.(values.adrEquipmentIsAdrCertified ? values : { ...values, ...NO_ADR_DETAILS })
      }
      onKeyDown={preventEnterSubmit}
      onValuesChange={handleValuesChange}
      scrollToFirstError
      validateTrigger="onBlur"
    >
      <FormSection title={text("identity")}>
        <Row gutter={[24, 0]}>
          <Half>
            <Form.Item
              extra={text("numberHint")}
              label={text("number")}
              name="number"
              rules={[{ message: text("numberRequired"), required: true, whitespace: true }]}
            >
              <Input placeholder={example("51C-482.16")} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item label={text("plate")} name="licensePlate">
              <Input placeholder={example("51C-482.16")} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item
              label={text("type")}
              name="type"
              rules={[
                { message: text("typeRequired"), required: true },
                allowedEnumRule(TRUCK_TYPES, t("forms.enum.legacyValue")),
              ]}
            >
              <EnumSelect options={TRUCK_TYPES.map((value) => ({ label: truckTypeLabel(value, t), value }))} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item
              label={text("capacity")}
              name="vehicleCapacity"
              rules={[
                { message: text("capacityRequired"), required: true },
                positiveNumberRule(t("forms.validation.positive")),
              ]}
            >
              <NumberInput placeholder={example((8000).toLocaleString(toIntlLocale(i18n.language)))} precision={0} unit="kg" />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item label={text("make")} name="make">
              <Input placeholder={example("Hino")} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item label={text("model")} name="model">
              <Input placeholder={example("FC")} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item
              label={text("year")}
              name="year"
              rules={[
                numberRangeRule({
                  max: new Date().getFullYear() + 1,
                  message: t("forms.validation.range", { max: new Date().getFullYear() + 1, min: 1990 }),
                  min: 1990,
                }),
              ]}
            >
              <NumberInput placeholder={example("2024")} precision={0} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item
              label={text("vin")}
              name="vin"
              normalize={(value?: string) => value?.toUpperCase()}
              rules={[vinWarningRule(t("forms.validation.vinWarning"))]}
            >
              <Input placeholder={text("vinHint")} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item label={text("plateState")} name="licensePlateState">
              <Input maxLength={50} />
            </Form.Item>
          </Half>
          {isEdit ? (
            <Half>
              <Form.Item
                label={text("status")}
                name="status"
                rules={[
                  { message: text("statusRequired"), required: true },
                  allowedEnumRule(TRUCK_STATUSES, t("forms.enum.legacyValue")),
                ]}
              >
                <EnumSelect options={TRUCK_STATUSES.map((value) => ({ label: truckStatusLabel(value, t), value }))} />
              </Form.Item>
            </Half>
          ) : (
            <Form.Item hidden name="status">
              <Input />
            </Form.Item>
          )}
        </Row>
      </FormSection>

      <FormSection title={text("drivers")}>
        <Row gutter={[24, 0]}>
          <Half>
            <Form.Item label={text("mainDriver")} name="mainDriverId">
              <EntityPicker labelFormat={driverLabel} placeholder={text("chooseDriver")} resource="drivers" />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item
              dependencies={["mainDriverId"]}
              label={text("coDriver")}
              name="secondaryDriverId"
              rules={[
                ({ getFieldValue }) => ({
                  validator: (_, value) =>
                    value && value === getFieldValue("mainDriverId")
                      ? Promise.reject(new Error(text("sameDriver")))
                      : Promise.resolve(),
                }),
              ]}
            >
              <EntityPicker
                excludeValues={mainDriverId ? [mainDriverId] : undefined}
                labelFormat={driverLabel}
                placeholder={text("chooseDriver")}
                resource="drivers"
              />
            </Form.Item>
          </Half>
        </Row>
      </FormSection>

      <FormSection title={text("hazmat")}>
        <Row gutter={[24, 0]}>
          <Half>
            <Form.Item label={text("placard")} name="isHazmatPlacarded" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item label={text("adr")} name="adrEquipmentIsAdrCertified" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Half>
          {isAdrCertified ? (
            <>
              <Half>
                <Form.Item extra={text("classesHint")} label={text("classes")} name="adrEquipmentAllowedClasses">
                  <Input />
                </Form.Item>
              </Half>
              <Half>
                <Form.Item label={text("orangePlate")} name="adrEquipmentOrangePlateNumber">
                  <Input placeholder={example("33/1203")} />
                </Form.Item>
              </Half>
            </>
          ) : null}
        </Row>
      </FormSection>

      {isModal ? null : (
        <FormFooterBar
          onCancel={onCancel}
          saveButtonProps={saveButtonProps}
          saveText={isEdit ? text("save") : t("trucks.create")}
        />
      )}
    </Form>
  );
};

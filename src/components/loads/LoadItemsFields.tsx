/** Ô nhập danh sách dòng hàng (Form.List, đơn vị kg/m³); dùng ở Load Show và wizard tạo Load. */
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Button, Form, Input, Space, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { EnumSelect } from "@/components/forms/EnumSelect";
import { allowedEnumRule } from "@/utils/forms/enumRule";
import { numberRangeRule, positiveNumberRule } from "@/utils/forms/fieldValidators";
import { NumberInput } from "@/components/forms/NumberInput";
import { LOAD_ITEM_UNITS } from "@/api/loads/loadItems.api";
import type { LoadItemFormRow } from "@/types/loads/loadItems.types";
import { VOLUME_TOLERANCE_M3, WEIGHT_TOLERANCE_KG, checkMeasure } from "@/utils/loads/loadItemsPayload";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

export interface LoadItemsFieldsProps {
  /** Tên field của Form.List. */
  name?: string;
  /** Tổng của Load để đối chiếu; bỏ trống khi Load chưa có số đo. */
  loadWeightKg?: number | null;
  loadVolumeM3?: number | null;
}

export function LoadItemsFields({ name = "items", loadWeightKg, loadVolumeM3 }: LoadItemsFieldsProps) {
  const { i18n, t } = useTranslation();
  const fmt = (value: number, maximumFractionDigits: number) =>
    value.toLocaleString(toIntlLocale(i18n.language), { maximumFractionDigits });
  const form = Form.useFormInstance();
  const rows = (Form.useWatch(name, form) as LoadItemFormRow[] | undefined) ?? [];
  const weight = checkMeasure(rows.map((row) => row?.weightKg), loadWeightKg, WEIGHT_TOLERANCE_KG);
  const volume = checkMeasure(rows.map((row) => row?.volumeM3), loadVolumeM3, VOLUME_TOLERANCE_M3);
  const unitOptions = LOAD_ITEM_UNITS.map((unit) => ({ value: unit, label: t(`loadDetail.items.units.${unit}`) }));

  return (
    <Space direction="vertical" size={8} style={{ width: "100%" }} data-testid="load-items-fields">
      <Form.List name={name}>
        {(fields, { add, remove }) => (
          <>
            {fields.map((field, index) => (
              <Space key={field.key} wrap align="start" style={{ width: "100%" }} data-testid={`load-item-row-${index}`}>
                <Typography.Text type="secondary" style={{ display: "inline-block", width: 24, paddingTop: 5 }}>{index + 1}</Typography.Text>
                <Form.Item
                  name={[field.name, "description"]}
                  rules={[
                    { required: true, whitespace: true, message: t("loadDetail.items.descriptionRequired") },
                    { max: 500, message: t("loadDetail.items.descriptionMax", { max: 500 }) },
                  ]}
                  style={{ marginBottom: 0, minWidth: 220 }}
                >
                  <Input placeholder={t("loadDetail.items.description")} aria-label={t("loadDetail.items.description")} />
                </Form.Item>
                <Form.Item
                  name={[field.name, "sku"]}
                  rules={[{ max: 100, message: t("loadDetail.items.skuMax", { max: 100 }) }]}
                  style={{ marginBottom: 0, width: 130 }}
                >
                  <Input placeholder={t("loadDetail.items.sku")} aria-label={t("loadDetail.items.sku")} />
                </Form.Item>
                <Form.Item
                  name={[field.name, "quantity"]}
                  rules={[
                    { required: true, message: t("loadDetail.items.quantityRequired") },
                    numberRangeRule({ message: t("forms.validation.minValue", { min: 1 }), min: 1 }),
                  ]}
                  style={{ marginBottom: 0, width: 110 }}
                >
                  <NumberInput precision={0} placeholder={t("loadDetail.items.quantity")} aria-label={t("loadDetail.items.quantity")} />
                </Form.Item>
                <Form.Item
                  name={[field.name, "unit"]}
                  rules={[
                    { required: true, message: t("loadDetail.items.unitRequired") },
                    allowedEnumRule(LOAD_ITEM_UNITS, t("forms.enum.legacyValue")),
                  ]}
                  style={{ marginBottom: 0, width: 120 }}
                >
                  <EnumSelect options={unitOptions} aria-label={t("loadDetail.items.unit")} />
                </Form.Item>
                <Form.Item
                  name={[field.name, "weightKg"]}
                  rules={[positiveNumberRule(t("forms.validation.positive"))]}
                  style={{ marginBottom: 0, width: 150 }}
                >
                  <NumberInput precision={2} placeholder={t("loadDetail.items.weight")} aria-label={t("loadDetail.items.weight")} data-testid={`load-item-weight-${index}`} />
                </Form.Item>
                <Form.Item
                  name={[field.name, "volumeM3"]}
                  rules={[positiveNumberRule(t("forms.validation.positive"))]}
                  style={{ marginBottom: 0, width: 140 }}
                >
                  <NumberInput precision={3} placeholder={t("loadDetail.items.volume")} aria-label={t("loadDetail.items.volume")} />
                </Form.Item>
                <Button icon={<DeleteOutlined />} danger type="text" aria-label={t("loadDetail.items.remove")} onClick={() => remove(field.name)} />
              </Space>
            ))}
            <Button icon={<PlusOutlined />} onClick={() => add({ quantity: 1, unit: "PALLET" })} data-testid="load-item-add">
              {t("loadDetail.items.add")}
            </Button>
          </>
        )}
      </Form.List>
      <Typography.Text type="secondary">{t("loadDetail.items.hint")}</Typography.Text>
      {!weight.matches && weight.total !== null && loadWeightKg != null && (
        <Alert type="warning" showIcon data-testid="load-items-weight-mismatch"
          message={t("loadDetail.items.weightMismatch", { lines: fmt(weight.total, 2), load: fmt(loadWeightKg, 2) })} />
      )}
      {!volume.matches && volume.total !== null && loadVolumeM3 != null && (
        <Alert type="warning" showIcon
          message={t("loadDetail.items.volumeMismatch", { lines: fmt(volume.total, 3), load: fmt(loadVolumeM3, 3) })} />
      )}
    </Space>
  );
}

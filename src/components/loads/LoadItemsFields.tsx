/**
 * Ô nhập danh sách dòng hàng (Form.List, đơn vị kg/m³ cho cả dòng); dùng ở Load Show.
 * Dùng chung bố cục bảng có tên cột với `LoadGoodsFields` để nút xóa không rớt dòng.
 */
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Button, Flex, Form, Input, Table, Typography, type TableProps } from "antd";
import { useTranslation } from "react-i18next";

import { LOAD_ITEM_UNITS } from "@/api/loads/loadItems.api";
import { EnumSelect } from "@/components/forms/EnumSelect";
import { NumberInput } from "@/components/forms/NumberInput";
import type { LoadItemFormRow } from "@/types/loads/loadItems.types";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { allowedEnumRule } from "@/utils/forms/enumRule";
import { numberRangeRule, positiveNumberRule } from "@/utils/forms/fieldValidators";
import { VOLUME_TOLERANCE_M3, WEIGHT_TOLERANCE_KG, checkMeasure } from "@/utils/loads/loadItemsPayload";

export interface LoadItemsFieldsProps {
  /** Tên field của Form.List. */
  name?: string;
  /** Tổng của Load để đối chiếu; bỏ trống khi Load chưa có số đo. */
  loadWeightKg?: number | null;
  loadVolumeM3?: number | null;
}

interface ItemRow {
  index: number;
  key: number;
  name: number;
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

  const columns = (remove: (rowName: number) => void): TableProps<ItemRow>["columns"] => [
    {
      title: t("loadDetail.items.lineNo"),
      width: 48,
      render: (_, { index }) => <Typography.Text type="secondary">{index + 1}</Typography.Text>,
    },
    {
      title: t("loadDetail.items.description"),
      render: (_, { name: rowName }) => (
        <Form.Item
          name={[rowName, "description"]}
          rules={[
            { required: true, whitespace: true, message: t("loadDetail.items.descriptionRequired") },
            { max: 500, message: t("loadDetail.items.descriptionMax", { max: 500 }) },
          ]}
          style={{ marginBottom: 0, minWidth: 180 }}
        >
          <Input placeholder={t("loadDetail.items.description")} aria-label={t("loadDetail.items.description")} />
        </Form.Item>
      ),
    },
    {
      title: t("loadDetail.items.sku"),
      width: 120,
      render: (_, { name: rowName }) => (
        <Form.Item
          name={[rowName, "sku"]}
          rules={[{ max: 100, message: t("loadDetail.items.skuMax", { max: 100 }) }]}
          style={{ marginBottom: 0 }}
        >
          <Input placeholder={t("loadDetail.items.sku")} aria-label={t("loadDetail.items.sku")} />
        </Form.Item>
      ),
    },
    {
      title: t("loadDetail.items.quantity"),
      width: 104,
      render: (_, { name: rowName }) => (
        <Form.Item
          name={[rowName, "quantity"]}
          rules={[
            { required: true, message: t("loadDetail.items.quantityRequired") },
            numberRangeRule({ message: t("forms.validation.minValue", { min: 1 }), min: 1 }),
          ]}
          style={{ marginBottom: 0 }}
        >
          <NumberInput precision={0} placeholder={t("loadDetail.items.quantity")} aria-label={t("loadDetail.items.quantity")} />
        </Form.Item>
      ),
    },
    {
      title: t("loadDetail.items.unit"),
      width: 120,
      render: (_, { name: rowName }) => (
        <Form.Item
          name={[rowName, "unit"]}
          rules={[
            { required: true, message: t("loadDetail.items.unitRequired") },
            allowedEnumRule(LOAD_ITEM_UNITS, t("forms.enum.legacyValue")),
          ]}
          style={{ marginBottom: 0 }}
        >
          <EnumSelect options={unitOptions} aria-label={t("loadDetail.items.unit")} />
        </Form.Item>
      ),
    },
    {
      title: t("loadDetail.items.weight"),
      width: 145,
      render: (_, { index, name: rowName }) => (
        <Form.Item
          name={[rowName, "weightKg"]}
          rules={[positiveNumberRule(t("forms.validation.positive"))]}
          style={{ marginBottom: 0 }}
        >
          <NumberInput
            precision={2}
            placeholder={t("loadDetail.items.weight")}
            aria-label={t("loadDetail.items.weight")}
            data-testid={`load-item-weight-${index}`}
          />
        </Form.Item>
      ),
    },
    {
      title: t("loadDetail.items.volume"),
      width: 135,
      render: (_, { name: rowName }) => (
        <Form.Item
          name={[rowName, "volumeM3"]}
          rules={[positiveNumberRule(t("forms.validation.positive"))]}
          style={{ marginBottom: 0 }}
        >
          <NumberInput precision={3} placeholder={t("loadDetail.items.volume")} aria-label={t("loadDetail.items.volume")} />
        </Form.Item>
      ),
    },
    {
      key: "remove",
      width: 48,
      render: (_, { name: rowName }) => (
        <Button
          icon={<DeleteOutlined />}
          danger
          type="text"
          aria-label={t("loadDetail.items.remove")}
          onClick={() => remove(rowName)}
        />
      ),
    },
  ];

  return (
    <Flex gap={8} vertical style={{ width: "100%" }} data-testid="load-items-fields">
      <Form.List name={name}>
        {(fields, { add, remove }) => (
          <Table<ItemRow>
            className="goods-table"
            columns={columns(remove) ?? []}
            dataSource={fields.map(({ key, name: rowName }, index) => ({ index, key, name: rowName }))}
            footer={() => (
              <Button block icon={<PlusOutlined />} onClick={() => add({ quantity: 1, unit: "PALLET" })} data-testid="load-item-add" type="dashed">
                {t("loadDetail.items.add")}
              </Button>
            )}
            onRow={(row) => ({ "data-testid": `load-item-row-${row.index}` }) as Record<string, string>}
            pagination={false}
            scroll={{ x: 880 }}
            size="small"
          />
        )}
      </Form.List>
      <Typography.Text type="secondary">{t("loadDetail.items.hint")}</Typography.Text>
      {!weight.matches && weight.total !== null && loadWeightKg != null && (
        <Alert
          type="warning"
          showIcon
          data-testid="load-items-weight-mismatch"
          message={t("loadDetail.items.weightMismatch", { lines: fmt(weight.total, 2), load: fmt(loadWeightKg, 2) })}
        />
      )}
      {!volume.matches && volume.total !== null && loadVolumeM3 != null && (
        <Alert
          type="warning"
          showIcon
          message={t("loadDetail.items.volumeMismatch", { lines: fmt(volume.total, 3), load: fmt(loadVolumeM3, 3) })}
        />
      )}
    </Flex>
  );
}

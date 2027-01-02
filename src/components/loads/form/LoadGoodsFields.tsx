/** Bảng dòng hàng lúc tạo đơn: mỗi dòng một loại hàng, số đo tính cho một kiện. */
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Flex, Form, Input, Select, Table, Typography, type TableProps } from "antd";
import { useTranslation } from "react-i18next";

import { LOAD_ITEM_UNITS } from "@/api/loads/loadItems.api";
import { NumberInput } from "@/components/forms/NumberInput";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { LoadGoodsRow } from "@/types/loads/loadItems.types";
import { numberRangeRule, positiveNumberRule } from "@/utils/forms/fieldValidators";
import { EMPTY_GOODS_ROW, goodsTotals, isBlankGoodsRow } from "@/utils/loads/loadGoods";

interface Row {
  key: number;
  name: number;
}

export function LoadGoodsFields() {
  const { t } = useTranslation();
  const { number } = useLoadFormat();
  const form = Form.useFormInstance();
  const rows = Form.useWatch("items", form) as LoadGoodsRow[] | undefined;
  const { packages, volumeM3, weightKg } = goodsTotals(rows);
  const units = LOAD_ITEM_UNITS.map((unit) => ({ value: unit, label: t(`loadDetail.items.units.${unit}`) }));

  const columns = (remove: (name: number) => void, canRemove: boolean): TableProps<Row>["columns"] => [
    {
      title: t("loadForm.goods.description"),
      render: (_, { name }) => (
        <Form.Item
          name={[name, "description"]}
          rules={[
            { max: 500, message: t("loadForm.maxLength", { max: 500 }) },
            ({ getFieldValue }) => ({
              validator: async (_rule, value: string | undefined) => {
                if (value?.trim() || isBlankGoodsRow(getFieldValue(["items", name]) as LoadGoodsRow | undefined)) return;
                throw new Error(t("loadDetail.items.descriptionRequired"));
              },
            }),
          ]}
        >
          <Input aria-label={t("loadForm.goods.description")} placeholder={t("loadForm.goods.descriptionPlaceholder")} />
        </Form.Item>
      ),
    },
    {
      title: t("loadForm.goods.unit"),
      width: 130,
      render: (_, { name }) => (
        <Form.Item name={[name, "unit"]}>
          <Select aria-label={t("loadForm.goods.unit")} options={units} />
        </Form.Item>
      ),
    },
    {
      title: t("loadForm.goods.quantity"),
      width: 104,
      render: (_, { name }) => (
        <Form.Item
          name={[name, "quantity"]}
          rules={[
            { required: true, message: t("loadForm.goods.quantityRequired") },
            numberRangeRule({ message: t("forms.validation.minValue", { min: 1 }), min: 1 }),
          ]}
        >
          <NumberInput aria-label={t("loadForm.goods.quantity")} precision={0} />
        </Form.Item>
      ),
    },
    {
      title: t("loadForm.goods.kgEach"),
      width: 130,
      render: (_, { name }) => (
        <Form.Item name={[name, "kgEach"]} rules={[positiveNumberRule(t("forms.validation.positive"))]}>
          <NumberInput aria-label={t("loadForm.goods.kgEach")} data-testid={`load-goods-kg-${name}`} placeholder={t("loadForm.goods.unknown")} precision={2} />
        </Form.Item>
      ),
    },
    {
      title: t("loadForm.goods.m3Each"),
      width: 130,
      render: (_, { name }) => (
        <Form.Item name={[name, "m3Each"]} rules={[positiveNumberRule(t("forms.validation.positive"))]}>
          <NumberInput aria-label={t("loadForm.goods.m3Each")} placeholder={t("loadForm.goods.unknown")} precision={3} />
        </Form.Item>
      ),
    },
    {
      key: "remove",
      width: 48,
      render: (_, { name }) => (
        <Button aria-label={t("loadDetail.items.remove")} disabled={!canRemove} icon={<DeleteOutlined />} onClick={() => remove(name)} type="text" />
      ),
    },
  ];

  return (
    <Flex data-testid="load-goods-fields" gap={12} vertical>
      <Form.List name="items">
        {(fields, { add, remove }) => (
          <Table<Row>
            className="goods-table"
            columns={columns(remove, fields.length > 1) ?? []}
            dataSource={fields.map(({ key, name }) => ({ key, name }))}
            footer={() => (
              <Button block data-testid="load-goods-add" icon={<PlusOutlined />} onClick={() => add({ ...EMPTY_GOODS_ROW })} type="dashed">
                {t("loadDetail.items.add")}
              </Button>
            )}
            pagination={false}
            scroll={{ x: 760 }}
            size="small"
          />
        )}
      </Form.List>
      <Typography.Text type="secondary">{t("loadForm.goods.perPackageHint")}</Typography.Text>
      {packages > 0 ? (
        <Typography.Text data-testid="load-goods-total" type="secondary">
          {[
            t("loadForm.goods.total", { packages: number(packages) }),
            weightKg === null ? null : `${number(weightKg, 2)} kg`,
            volumeM3 === null ? null : `${number(volumeM3, 3)} m³`,
          ].filter(Boolean).join(", ")}
        </Typography.Text>
      ) : null}
    </Flex>
  );
}

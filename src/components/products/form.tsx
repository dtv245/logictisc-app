/**
 * Chứa các field dùng chung cho create và edit product.
 */

import {
  Form,
  Input,
  InputNumber,
  Switch,
  type FormInstance,
  type FormProps,
} from "antd";
import { useTranslation } from "react-i18next";

import { FormGrid } from "@/components/forms/FormGrid";
import type { FormGridColumns, FormGridItem } from "@/components/forms/FormGrid";
import type { ProductFormValues } from "@/types/products/products.types";
import { numberRangeRule } from "@/utils/forms/fieldValidators";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

interface ProductFormProps {
  /**
   * Số cột ở màn rộng. Mặc định `1` cho modal; trang create/edit truyền `2`.
   */
  columns?: FormGridColumns;
  form?: FormInstance<ProductFormValues>;
  formProps: FormProps<ProductFormValues>;
}

export const ProductForm = ({ columns = 1, form, formProps }: ProductFormProps) => {
  const { t } = useTranslation();

  // `description` là `TextArea` nên chiếm cả chiều ngang — cùng quy tắc với
  // `isFullWidthControl` của `resourceFormDefinitions`.
  const items: FormGridItem[] = [
    {
      key: "name",
      node: (
        <Form.Item
          label={t("products.fields.name")}
          name="name"
          rules={[{ required: true, message: t("products.fields.nameRequired") }]}
        >
          <Input />
        </Form.Item>
      ),
    },
    {
      key: "sku",
      node: (
        <Form.Item
          label={t("products.fields.sku")}
          name="sku"
          rules={[{ required: true, message: t("products.fields.skuRequired") }]}
        >
          <Input />
        </Form.Item>
      ),
    },
    {
      fullWidth: true,
      key: "description",
      node: (
        <Form.Item label={t("products.fields.description")} name="description">
          <Input.TextArea rows={4} />
        </Form.Item>
      ),
    },
    {
      key: "price",
      node: (
        <Form.Item
          label={t("products.fields.price")}
          name="price"
          rules={[
            { required: true, message: t("products.fields.priceRequired") },
            numberRangeRule({ message: t("forms.validation.nonNegative"), min: 0 }),
          ]}
        >
          <InputNumber changeOnBlur={false} precision={2} className="full-width" />
        </Form.Item>
      ),
    },
    {
      key: "stockQuantity",
      node: (
        <Form.Item
          label={t("products.fields.stockQuantity")}
          name="stockQuantity"
          rules={[
            { required: true, message: t("products.fields.stockQuantityRequired") },
            numberRangeRule({ message: t("forms.validation.nonNegative"), min: 0 }),
          ]}
        >
          <InputNumber changeOnBlur={false} precision={0} className="full-width" />
        </Form.Item>
      ),
    },
    {
      key: "active",
      node: (
        <Form.Item
          label={t("products.fields.active")}
          name="active"
          valuePropName="checked"
        >
          <Switch />
        </Form.Item>
      ),
    },
  ];

  return (
    <Form<ProductFormValues> form={form ?? formProps.form} {...formProps} layout="vertical" onKeyDown={preventEnterSubmit}>
      <FormGrid columns={columns} items={items} />
    </Form>
  );
};

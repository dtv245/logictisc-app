/**
 * Hiển thị form tạo product bằng Refine useForm.
 */

import { Create, useForm } from "@refinedev/antd";

import type { ApiError } from "@/types/api.types";
import { ProductForm } from "@/features/products/components/form";
import type { Product, ProductFormValues } from "@/types/products/products.types";

export const ProductCreate = () => {
  // useForm kết nối validation, mutation và redirect với Product resource.
  const { form, formProps, saveButtonProps } = useForm<
    Product,
    ApiError,
    ProductFormValues
  >({
    action: "create",
    resource: "products",
    redirect: "list",
  });

  return (
    <Create saveButtonProps={saveButtonProps}>
      <ProductForm
        columns={2}
        form={form}
        formProps={{
          ...formProps,
          initialValues: {
            active: true,
            price: 0,
            stockQuantity: 0,
          },
        }}
      />
    </Create>
  );
};

/**
 * Barrel export của Product resource.
 */

export {
  useProductColumns,
  productColumns,
} from "@/features/products/components/columns";
export { ProductCreate } from "@/pages/products/create";
export { ProductEdit } from "@/pages/products/edit";
export { ProductList } from "@/pages/products/list";
export { productsResource } from "@/features/products/products.resource";
export { ProductShow } from "@/pages/products/show";
export type {
  Product,
  ProductFormValues,
  ProductSearchValues,
} from "@/types/products/products.types";

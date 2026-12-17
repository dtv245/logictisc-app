/**
 * Barrel export của Product resource.
 */

export {
  useProductColumns,
  productColumns,
} from "@/components/products/columns";
export { ProductCreate } from "@/pages/products/create";
export { ProductEdit } from "@/pages/products/edit";
export { ProductList } from "@/pages/products/list";
export { productsResource } from "@/resources/products.resource";
export { ProductShow } from "@/pages/products/show";
export type {
  Product,
  ProductFormValues,
  ProductSearchValues,
} from "@/types/products/products.types";

/**
 * Khai báo Product resource cho Refine.
 */

import { LayoutGrid } from "lucide-react";

import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";

export const productsResource = createResourceConfig({
  icon: LayoutGrid,
  label: "Sản phẩm",
  name: "products",
  routes: routes.resources.products,
});

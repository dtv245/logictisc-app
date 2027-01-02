/** Khai báo Customer resource cho Refine. */
import { Building2 } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const customersResource = createResourceConfig({
  icon: Building2,
  label: "Khách hàng",
  name: "customers",
  routes: routes.resources.customers,
});

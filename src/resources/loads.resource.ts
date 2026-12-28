/** Khai báo Load resource cho Refine. */
import { Truck } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";

export const loadsResource = createResourceConfig({
  icon: Truck,
  label: "Đơn hàng",
  name: "loads",
  routes: routes.resources.loads,
});

/** Khai báo Truck resource cho Refine. */
import { Truck } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const trucksResource = createResourceConfig({
  icon: Truck,
  label: "Xe",
  name: "trucks",
  routes: routes.resources.trucks,
});

/** Khai báo Maintenance resource cho Refine. */
import { Wrench } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const maintenanceResource = createResourceConfig({
  icon: Wrench,
  label: "Bảo trì",
  name: "maintenance",
  routes: routes.resources.maintenance,
});

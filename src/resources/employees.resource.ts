/** Khai báo Employee resource cho Refine. */
import { Users } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const employeesResource = createResourceConfig({
  icon: Users,
  label: "Nhân viên",
  name: "employees",
  routes: routes.resources.employees,
});

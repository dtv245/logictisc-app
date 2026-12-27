/** Khai báo Truck resource cho Refine. */
import { TruckOutlined } from "@ant-design/icons";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const trucksResource = createResourceConfig({
  icon: TruckOutlined,
  label: "Xe",
  name: "trucks",
  routes: routes.resources.trucks,
});

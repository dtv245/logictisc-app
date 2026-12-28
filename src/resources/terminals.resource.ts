/** Khai báo Terminal resource cho Refine. */
import { MapPin } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const terminalsResource = createResourceConfig({
  icon: MapPin,
  label: "Terminal",
  name: "terminals",
  routes: routes.resources.terminals,
});

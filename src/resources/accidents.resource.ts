/** Khai báo Accident resource cho Refine. */
import { TriangleAlert } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const accidentsResource = createResourceConfig({
  icon: TriangleAlert,
  label: "Tai nạn",
  name: "accidents",
  routes: routes.resources.accidents,
});

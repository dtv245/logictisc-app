/** Khai báo Trip resource cho Refine. */
import { MapPin } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const tripsResource = createResourceConfig({
  icon: MapPin,
  label: "Hành trình",
  name: "trips",
  routes: routes.resources.trips,
});

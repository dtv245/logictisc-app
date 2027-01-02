import { Users } from "lucide-react";

import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";

export const driversResource = createResourceConfig({
  icon: Users,
  label: "Tài xế",
  name: "drivers",
  routes: routes.resources.drivers,
});

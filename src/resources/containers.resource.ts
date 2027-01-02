/** Khai báo Container resource cho Refine. */
import { Package } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const containersResource = createResourceConfig({
  icon: Package,
  label: "Container",
  name: "containers",
  routes: routes.resources.containers,
});

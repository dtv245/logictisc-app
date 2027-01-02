/** Khai báo DVIR resource cho Refine. */
import { ShieldCheck } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const dvirResource = createResourceConfig({
  icon: ShieldCheck,
  label: "DVIR",
  name: "dvir",
  routes: routes.resources.dvir,
});

/** Khai báo HOS/ELD resource cho Refine. */
import { Timer } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const hosEldResource = createResourceConfig({
  icon: Timer,
  label: "HOS / ELD",
  name: "hos-eld",
  routes: routes.resources.hosEld,
});

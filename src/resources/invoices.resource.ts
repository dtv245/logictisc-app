/** Khai báo Invoice resource cho Refine. */
import { FileCheck } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const invoicesResource = createResourceConfig({
  icon: FileCheck,
  label: "Hóa đơn",
  name: "invoices",
  routes: routes.resources.invoices,
});

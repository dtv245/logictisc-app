/** Khai báo Payment resource cho Refine. */
import { CreditCard } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const paymentsResource = createResourceConfig({
  icon: CreditCard,
  label: "Thanh toán",
  name: "payments",
  routes: routes.resources.payments,
});

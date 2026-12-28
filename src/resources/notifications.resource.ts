/** Khai báo Notification resource cho Refine. */
import { Bell } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const notificationsResource = createResourceConfig({
  icon: Bell,
  label: "Thông báo",
  name: "notifications",
  routes: routes.resources.notifications,
});

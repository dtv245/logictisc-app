/** Khai báo Load Board resource cho Refine. */
import { ClipboardList } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const loadBoardResource = createResourceConfig({
  icon: ClipboardList,
  label: "Load Board",
  name: "load-board",
  routes: routes.resources.loadBoard,
});

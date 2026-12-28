/** Khai báo Document resource cho Refine. */
import { FileText } from "lucide-react";
import { routes } from "@/constants/routes";
import { createResourceConfig } from "@/lib/resourceConfig";
export const documentsResource = createResourceConfig({
  icon: FileText,
  label: "Tài liệu",
  name: "documents",
  routes: routes.resources.documents,
});

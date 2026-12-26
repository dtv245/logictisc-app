/** Danh sách đơn hàng. Bấm một dòng mở ngăn xem nhanh; nút tạo dẫn sang trang tạo đơn. */
import { CreateButton } from "@refinedev/antd";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { loadColumns } from "@/components/loads/columns";
import { routes } from "@/constants/routes";
import type { Load } from "@/types/loads/load.types";

export const LoadList = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <ResourceListPage<Load>
      columns={loadColumns}
      headerButtons={() => <CreateButton>{t("loadList.create")}</CreateButton>}
      onEdit={(id) => navigate(routes.resources.loads.edit.replace(":id", encodeURIComponent(id)))}
      resource="loads"
    />
  );
};

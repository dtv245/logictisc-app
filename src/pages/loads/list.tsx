/** Danh sách đơn hàng. Bấm một dòng mở ngăn xem nhanh; nút tạo dẫn sang trang tạo đơn. */
import { CreateButton } from "@refinedev/antd";
import { useTranslation } from "react-i18next";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { loadColumns } from "@/components/loads/columns";
import { LoadQuickView } from "@/components/loads/LoadQuickView";
import type { Load } from "@/types/loads/load.types";

export const LoadList = () => {
  const { t } = useTranslation();
  return (
    <ResourceListPage<Load>
      columns={loadColumns}
      headerButtons={() => <CreateButton>{t("loadList.create")}</CreateButton>}
      quickView={(props) => <LoadQuickView {...props} />}
      resource="loads"
    />
  );
};

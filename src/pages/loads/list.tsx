/** Danh sách đơn hàng. Bấm một dòng mở ngăn xem nhanh; nút tạo mở ngăn 680px trên trang hiện tại. */
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { loadColumns } from "@/components/loads/columns";
import { LoadQuickView } from "@/components/loads/LoadQuickView";
import { LinkButton } from "@/components/ui/LinkButton";
import { routes } from "@/constants/routes";
import type { Load } from "@/types/loads/load.types";
import { drawerLocationState } from "@/utils/router/backgroundLocation";

export const LoadList = () => {
  const { t } = useTranslation();
  const location = useLocation();
  return (
    <ResourceListPage<Load>
      columns={loadColumns}
      headerButtons={() => (
        <LinkButton
          icon={<Plus aria-hidden size={16} />}
          state={drawerLocationState(location)}
          to={routes.resources.loads.create}
          type="primary"
        >
          {t("loadList.create")}
        </LinkButton>
      )}
      quickView={(props) => <LoadQuickView {...props} />}
      resource="loads"
    />
  );
};

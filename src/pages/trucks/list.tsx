/** Danh sách xe: bảng phân trang, lọc theo tình trạng và loại thùng, ngăn xem nhanh có bản đồ. */
import { EnvironmentOutlined, PlusOutlined } from "@ant-design/icons";
import { useCan } from "@refinedev/core";
import { Button } from "antd";
import { useTranslation } from "react-i18next";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { TruckCreateModal } from "@/components/trucks/TruckCreateModal";
import { TruckQuickView } from "@/components/trucks/TruckQuickView";
import { truckColumns } from "@/components/trucks/columns";
import { LinkButton } from "@/components/ui/LinkButton";
import { routes } from "@/constants/routes";
import type { Truck } from "@/types/trucks/truck.types";

const MapButton = () => {
  const { t } = useTranslation();
  // Bản đồ xe đọc danh sách đơn, nên dùng đúng quyền của mục "Bản đồ xe" trong menu.
  const canOpenMap = useCan({ action: "list", resource: "loads" }).data?.can === true;
  return canOpenMap ? (
    <LinkButton icon={<EnvironmentOutlined />} to={routes.tmsFlow.liveTracking}>{t("trucks.viewOnMap")}</LinkButton>
  ) : null;
};

export const TruckList = () => {
  const { t } = useTranslation();
  return (
    <ResourceListPage<Truck>
      columns={truckColumns}
      extraButtons={<MapButton />}
      headerButtons={() => (
        <TruckCreateModal
          trigger={(show) => (
            <Button icon={<PlusOutlined />} onClick={show} type="primary">{t("trucks.create")}</Button>
          )}
        />
      )}
      quickView={(props) => <TruckQuickView {...props} />}
      resource="trucks"
    />
  );
};

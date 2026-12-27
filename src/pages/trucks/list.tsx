/** Danh sách xe: bảng phân trang, lọc theo tình trạng và loại thùng, ngăn xem nhanh có bản đồ. */
import { EnvironmentOutlined, PlusOutlined } from "@ant-design/icons";
import { useCan } from "@refinedev/core";
import { Button, Flex } from "antd";
import { useTranslation } from "react-i18next";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { TruckCreateModal } from "@/components/trucks/TruckCreateModal";
import { TruckQuickView } from "@/components/trucks/TruckQuickView";
import { truckColumns } from "@/components/trucks/columns";
import { LinkButton } from "@/components/ui/LinkButton";
import { routes } from "@/constants/routes";
import type { Truck } from "@/types/trucks/truck.types";

const ListActions = () => {
  const { t } = useTranslation();
  // Bản đồ xe đọc danh sách đơn, nên dùng đúng quyền của mục "Bản đồ xe" trong menu.
  const canOpenMap = useCan({ action: "list", resource: "loads" }).data?.can === true;
  const canCreate = useCan({ action: "create", resource: "trucks" }).data?.can === true && getResourceCapabilities("trucks").create;

  return (
    <Flex gap={8} wrap>
      {canOpenMap ? (
        <LinkButton icon={<EnvironmentOutlined />} to={routes.tmsFlow.liveTracking}>{t("trucks.viewOnMap")}</LinkButton>
      ) : null}
      {canCreate ? (
        <TruckCreateModal
          trigger={(show) => (
            <Button icon={<PlusOutlined />} onClick={show} type="primary">{t("trucks.create")}</Button>
          )}
        />
      ) : null}
    </Flex>
  );
};

export const TruckList = () => (
  <ResourceListPage<Truck>
    columns={truckColumns}
    headerButtons={<ListActions />}
    quickView={(props) => <TruckQuickView {...props} />}
    resource="trucks"
  />
);

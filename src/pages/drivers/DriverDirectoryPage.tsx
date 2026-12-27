/** Danh sách tài xế: ai rảnh, ai đang chạy, ai sắp hết hạn giấy tờ. */
import { ClockCircleOutlined, EnvironmentOutlined, PlusOutlined } from "@ant-design/icons";
import { useCan } from "@refinedev/core";
import { Flex } from "antd";
import { useTranslation } from "react-i18next";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { DriverQuickView } from "@/components/drivers/DriverQuickView";
import { driverColumns, type DriverListRow } from "@/components/drivers/columns";
import { LinkButton } from "@/components/ui/LinkButton";
import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { routes } from "@/constants/routes";
import { useDriverBoard } from "@/hooks/drivers/useDriverBoard";

const useAllowed = (resource: string, action: string) => useCan({ action, resource }).data?.can === true;

const ListActions = () => {
  const { t } = useTranslation();
  const canOpenMap = useAllowed("loads", "list");
  const canViewAttendance = useAllowed("drivers", "ATTENDANCE_VIEW");
  const canCreate = useAllowed("drivers", "create") && getResourceCapabilities("drivers").create;

  return (
    <Flex gap={8} wrap>
      {canOpenMap ? (
        <LinkButton icon={<EnvironmentOutlined />} to={routes.tmsFlow.liveTracking}>{t("drivers.viewOnMap")}</LinkButton>
      ) : null}
      {canViewAttendance ? (
        <LinkButton icon={<ClockCircleOutlined />} to={driverProfileRoutes.attendance}>{t("drivers.attendance")}</LinkButton>
      ) : null}
      {canCreate ? (
        <LinkButton icon={<PlusOutlined />} to={routes.resources.drivers.create} type="primary">{t("drivers.create")}</LinkButton>
      ) : null}
    </Flex>
  );
};

export const DriverDirectoryPage = () => {
  const board = useDriverBoard();
  return (
    <ResourceListPage<DriverListRow>
      columns={driverColumns(board)}
      headerButtons={<ListActions />}
      quickView={(props) => <DriverQuickView {...props} board={board} />}
      resource="drivers"
      tabCounts={board.counts}
    />
  );
};

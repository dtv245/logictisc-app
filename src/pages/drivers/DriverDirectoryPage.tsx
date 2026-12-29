/** Danh sách tài xế: ai rảnh, ai đang chạy, ai sắp hết hạn giấy tờ. */
import { ClockCircleOutlined, EnvironmentOutlined, PlusOutlined } from "@ant-design/icons";
import { useCan } from "@refinedev/core";
import { useTranslation } from "react-i18next";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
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

  return (
    <>
      {canOpenMap ? (
        <LinkButton icon={<EnvironmentOutlined />} to={routes.tmsFlow.liveTracking}>{t("drivers.viewOnMap")}</LinkButton>
      ) : null}
      {canViewAttendance ? (
        <LinkButton icon={<ClockCircleOutlined />} to={driverProfileRoutes.attendance}>{t("drivers.attendance")}</LinkButton>
      ) : null}
    </>
  );
};

export const DriverDirectoryPage = () => {
  const { t } = useTranslation();
  const board = useDriverBoard();
  return (
    <ResourceListPage<DriverListRow>
      columns={driverColumns(board)}
      extraButtons={<ListActions />}
      headerButtons={() => (
        <LinkButton icon={<PlusOutlined />} to={routes.resources.drivers.create} type="primary">{t("drivers.create")}</LinkButton>
      )}
      quickView={(props) => <DriverQuickView {...props} board={board} />}
      resource="drivers"
      tabCounts={board.counts}
    />
  );
};

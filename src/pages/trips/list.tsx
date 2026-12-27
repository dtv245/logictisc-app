/**
 * Danh sách chuyến xe: bảng phân trang và ngăn xem nhanh có bản đồ.
 * `?truck=` (từ thanh ngữ cảnh TMS) lọc bảng theo xe.
 */
import { EnvironmentOutlined } from "@ant-design/icons";
import { CreateButton } from "@refinedev/antd";
import { useCan } from "@refinedev/core";
import { Button, Flex } from "antd";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { TripCreateModal } from "@/components/trips/TripCreateModal";
import { TripQuickView } from "@/components/trips/TripQuickView";
import { tripColumns } from "@/components/trips/columns";
import { routes } from "@/constants/routes";
import type { Trip } from "@/types/trips/trip.types";

const ListActions = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // Bản đồ xe đọc danh sách đơn, nên dùng đúng quyền của mục "Bản đồ xe" trong menu.
  const { data: mapAccess } = useCan({ action: "list", resource: "loads" });
  const canCreateTrips = getResourceCapabilities("trips").create;
  const { data: createAccess } = useCan({ action: "create", resource: "trips" });

  return (
    <Flex gap={8} wrap>
      {mapAccess?.can ? (
        <Button icon={<EnvironmentOutlined />} onClick={() => navigate(routes.tmsFlow.liveTracking)}>
          {t("tripList.viewOnMap")}
        </Button>
      ) : null}
      {canCreateTrips && createAccess?.can ? (
        <TripCreateModal
          trigger={(show) => (
            <CreateButton
              onClick={(event) => {
                event.preventDefault();
                show();
              }}
            >
              {t("tripList.create")}
            </CreateButton>
          )}
        />
      ) : null}
    </Flex>
  );
};

export const TripList = () => {
  const [searchParams] = useSearchParams();
  const truckId = searchParams.get("truck");

  return (
    <ResourceListPage<Trip>
      columns={tripColumns}
      headerButtons={<ListActions />}
      initialFilters={truckId ? [{ field: "truckId", operator: "eq", value: truckId }] : undefined}
      quickView={(props) => <TripQuickView {...props} />}
      resource="trips"
    />
  );
};

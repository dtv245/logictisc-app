/**
 * Danh sách chuyến xe: bảng phân trang và ngăn xem nhanh có bản đồ.
 * `?truck=` (từ thanh ngữ cảnh TMS) lọc bảng theo xe; nút tạo mở ngăn 680px.
 */
import { useCan } from "@refinedev/core";
import { Button } from "antd";
import { Map, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { TripQuickView } from "@/components/trips/TripQuickView";
import { tripColumns } from "@/components/trips/columns";
import { LinkButton } from "@/components/ui/LinkButton";
import { routes } from "@/constants/routes";
import type { Trip } from "@/types/trips/trip.types";
import { drawerLocationState } from "@/utils/router/backgroundLocation";

const MapButton = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // Bản đồ xe đọc danh sách đơn, nên dùng đúng quyền của mục "Bản đồ xe" trong menu.
  const { data: mapAccess } = useCan({ action: "list", resource: "loads" });
  return mapAccess?.can ? (
    <Button icon={<Map aria-hidden size={16} />} onClick={() => navigate(routes.tmsFlow.liveTracking)}>
      {t("tripList.viewOnMap")}
    </Button>
  ) : null;
};

export const TripList = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const truckId = searchParams.get("truck");

  return (
    <ResourceListPage<Trip>
      columns={tripColumns}
      extraButtons={<MapButton />}
      headerButtons={() => (
        <LinkButton
          icon={<Plus aria-hidden size={16} />}
          state={drawerLocationState(location)}
          to={routes.resources.trips.create}
          type="primary"
        >
          {t("tripList.create")}
        </LinkButton>
      )}
      initialFilters={truckId ? [{ field: "truckId", operator: "eq", value: truckId }] : undefined}
      quickView={(props) => <TripQuickView {...props} />}
      resource="trips"
    />
  );
};

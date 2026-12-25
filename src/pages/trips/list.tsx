/**
 * Danh sách chuyến xe: bảng phân trang (ResourceListPage), không có bản đồ.
 * Bản đồ tuyến nằm ở trang chi tiết chuyến, tab "Lộ trình & Điểm dừng".
 * `?truck=` (từ thanh ngữ cảnh TMS) lọc bảng theo xe.
 */
import { CreateButton } from "@refinedev/antd";
import { useNavigate, useSearchParams } from "react-router-dom";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { TripCreateModal } from "@/components/trips/TripCreateModal";
import { tripColumns } from "@/components/trips/columns";
import { routes } from "@/constants/routes";
import type { Trip } from "@/types/trips/trip.types";

export const TripList = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const truckId = searchParams.get("truck");
  return (
    <ResourceListPage<Trip>
      columns={tripColumns}
      onEdit={(id) => navigate(routes.resources.trips.edit.replace(":id", encodeURIComponent(id)))}
      resource="trips"
      initialFilters={truckId ? [{ field: "truckId", operator: "eq", value: truckId }] : undefined}
      headerButtons={() => (
        <TripCreateModal trigger={(show) => <CreateButton onClick={(e) => { e.preventDefault(); show(); }} />} />
      )}
    />
  );
};

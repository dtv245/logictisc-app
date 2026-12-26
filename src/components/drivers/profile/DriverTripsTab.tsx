/**
 * Tab "Chuyến đi" của hồ sơ tài xế.
 *
 * Backend không có collection `GET /api/drivers/{id}/trips`; quan hệ đã xác
 * minh là `trucks.main_driver_id / secondary_driver_id` → `GET /api/trips?truckId=`.
 * Vì vậy tab hiển thị chuyến của xe mà tài xế đang phụ trách, và nói rõ giới
 * hạn đó — không suy ra lịch sử phân công chuyến không có nguồn.
 */

import { CarOutlined } from "@ant-design/icons";
import { Alert, Button, Empty, Table } from "antd";
import { useList } from "@refinedev/core";
import { useQuery } from "@tanstack/react-query";
import type { ColumnsType } from "antd/es/table";
import { Link, useNavigate } from "react-router-dom";

import { findTruckForDriver } from "@/api/tms-flow/tmsFlow.api";
import { StatusTag } from "@/components/ui/StatusTag";
import { statusTone } from "@/utils/statusTone";
import { routes } from "@/constants/routes";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { useCurrentTenant } from "@/hooks/useCurrentTenant";
import styles from "@/components/drivers/profile/DriverDetailPage.module.css";
import type { ApiError } from "@/types/api.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { formatDistance } from "@/utils/distance";
import { formatTripStatusLabel } from "@/utils/drivers/driverDetailFormatters";

export interface DriverTripsTabProps {
  driverId: string;
}

export function DriverTripsTab({ driverId }: DriverTripsTabProps) {
  const { tenant } = useCurrentTenant();
  const navigate = useNavigate();

  const trucksQuery = useQuery<TruckResponse | null, Error>({
    queryKey: ["driver-assigned-truck", tenant?.tenantKey, driverId],
    queryFn: () => findTruckForDriver(driverId),
    enabled: Boolean(driverId),
    staleTime: 60_000,
    retry: false,
  });

  const assignedTruck = trucksQuery.data ?? null;

  const tripsQuery = useList<Trip, ApiError>({
    resource: "trips",
    pagination: { current: 1, pageSize: 50 },
    filters: assignedTruck
      ? [{ field: "truckId", operator: "eq", value: assignedTruck.id }]
      : [],
    sorters: [{ field: "number", order: "desc" }],
    queryOptions: { enabled: Boolean(assignedTruck), staleTime: 60_000 },
  });

  if (trucksQuery.isLoading) {
    return <Table<Trip> loading columns={[]} dataSource={[]} pagination={false} />;
  }

  if (trucksQuery.isError) {
    return (
      <Alert
        message="Không tải được xe phụ trách của tài xế."
        description={trucksQuery.error?.message}
        showIcon
        type="error"
      />
    );
  }

  if (!assignedTruck) {
    return (
      <Empty description="Tài xế chưa được gán xe chính hoặc xe phụ nên chưa có chuyến để hiển thị." />
    );
  }

  if (tripsQuery.isError) {
    return (
      <Alert
        message="Không tải được danh sách chuyến của xe phụ trách."
        description={tripsQuery.error?.message}
        showIcon
        type="error"
      />
    );
  }

  const trips = tripsQuery.data?.data ?? [];

  const columns: ColumnsType<Trip> = [
    {
      title: "Số chuyến",
      dataIndex: "number",
      key: "number",
      render: (value: number, record: Trip) => (
        <Link
          className="table-number-link"
          to={routes.resources.trips.show.replace(":id", String(record.id))}
        >
          {value ?? "—"}
        </Link>
      ),
    },
    {
      title: "Tên chuyến",
      dataIndex: "name",
      key: "name",
      ellipsis: true,
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (value: string) => (
        <StatusTag label={formatTripStatusLabel(value)} tone={statusTone(value, "trips")} />
      ),
    },
    {
      title: "Quãng đường",
      dataIndex: "totalDistance",
      key: "totalDistance",
      align: "right",
      render: (value: number) =>
        Number.isFinite(Number(value))
          ? formatDistance(Number(value), "mi", { locale: "vi-VN" })
          : "—",
    },
    {
      title: "Xuất bến",
      dataIndex: "dispatchedAt",
      key: "dispatchedAt",
      render: (value: string | null | undefined) =>
        value ? formatDateTime(value) : "—",
    },
    {
      title: "Hoàn thành",
      dataIndex: "completedAt",
      key: "completedAt",
      render: (value: string | null | undefined) =>
        value ? formatDateTime(value) : "—",
    },
  ];

  const truckShowUrl = routes.resources.trucks.show.replace(
    ":id",
    encodeURIComponent(assignedTruck.id),
  );

  return (
    <div className={styles.tabStack}>
      <div className={styles.assignedTruckBanner}>
        <div className={styles.assignedTruckMeta}>
          <span className={styles.assignedTruckTitle}>
            <CarOutlined />
            <span>
              Xe phụ trách: {assignedTruck.number}
              {assignedTruck.licensePlate ? ` · ${assignedTruck.licensePlate}` : ""}
            </span>
          </span>
          <span className={styles.assignedTruckNote}>
            Hiển thị chuyến gắn với xe phụ trách; lịch sử phân công tài xế theo
            chuyến chưa có API riêng.
          </span>
        </div>

        <Button onClick={() => navigate(truckShowUrl)} size="small">
          Xem hồ sơ xe
        </Button>
      </div>

      {trips.length === 0 ? (
        <Empty description="Chưa có chuyến nào gắn với xe phụ trách của tài xế." />
      ) : (
        <Table<Trip>
          columns={columns}
          dataSource={trips}
          loading={tripsQuery.isLoading}
          pagination={false}
          rowKey="id"
          scroll={{ x: "max-content" }}
          size="small"
        />
      )}
    </div>
  );
}

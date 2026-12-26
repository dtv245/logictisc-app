/** Các cột của bảng đơn hàng. Backend chỉ sắp xếp được theo số đơn và trạng thái. */
import { createCrudColumns } from "@/components/crud/crudColumns";
import {
  LoadCargoCell,
  LoadDistanceCell,
  LoadFeeCell,
  LoadNextStepCell,
  LoadNumberCell,
  LoadRouteCell,
  LoadScheduleCell,
  LoadStatusCell,
  LoadTruckCell,
  LoadTypeCell,
} from "@/components/loads/LoadListCells";
import type { Load } from "@/types/loads/load.types";
import { loadStatusLabel } from "@/utils/loads/loadStatusLabel";

export const loadColumns = createCrudColumns<Load>(
  "loads",
  [
    {
      dataIndex: "number",
      titleKey: "loadList.columns.number",
      sorter: true,
      width: 150,
      render: (_, load) => <LoadNumberCell load={load} />,
    },
    {
      dataIndex: "originAddressCity",
      titleKey: "loadList.columns.route",
      render: (_, load) => <LoadRouteCell load={load} />,
    },
    {
      dataIndex: "requestedPickupDate",
      titleKey: "loadList.columns.schedule",
      render: (_, load) => <LoadScheduleCell load={load} />,
    },
    {
      dataIndex: "weightLbs",
      titleKey: "loadList.columns.cargo",
      numeric: true,
      render: (_, load) => <LoadCargoCell load={load} />,
    },
    {
      dataIndex: "type",
      titleKey: "loadList.columns.typeSource",
      render: (_, load) => <LoadTypeCell load={load} />,
    },
    {
      dataIndex: "assignedTruckNumber",
      titleKey: "loadList.columns.truck",
      render: (_, load) => <LoadTruckCell load={load} />,
    },
    {
      dataIndex: "distance",
      titleKey: "loadList.columns.distance",
      numeric: true,
      render: (_, load) => <LoadDistanceCell load={load} />,
    },
    {
      dataIndex: "deliveryCostAmount",
      titleKey: "loadList.columns.fee",
      numeric: true,
      render: (_, load) => <LoadFeeCell load={load} />,
    },
    {
      dataIndex: "status",
      titleKey: "loadList.columns.status",
      status: true,
      statusLabel: loadStatusLabel,
      sorter: true,
      render: (_, load) => <LoadStatusCell load={load} />,
    },
  ],
  {
    actionsWidth: 120,
    fixedActions: "right",
    renderActions: (load) => <LoadNextStepCell load={load} />,
  },
);

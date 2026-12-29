/** Các cột của bảng đơn hàng (8 cột, không mất dữ liệu). Backend chỉ sắp xếp được theo số đơn và trạng thái. */
import { createCrudColumns } from "@/components/crud/crudColumns";
import {
  LoadCargoCell,
  LoadFeeCell,
  LoadNextStepCell,
  LoadNumberCell,
  LoadRouteCell,
  LoadScheduleCell,
  LoadStatusCell,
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
      width: 190,
      render: (_, load) => <LoadStatusCell load={load} />,
    },
  ],
  {
    actionsWidth: 112,
    fixedActions: "right",
    renderActions: (load) => <LoadNextStepCell load={load} />,
  },
);

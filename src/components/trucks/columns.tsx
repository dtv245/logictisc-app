/** Cột của danh sách xe. */
import { createCrudColumns } from "@/components/crud/crudColumns";
import { TruckBodyCell, TruckCell, TruckDriversCell, TruckPlaceCell } from "@/components/trucks/TruckListCells";
import type { Truck } from "@/types/trucks/truck.types";
import { subjectStatusTones } from "@/utils/status/statusTone";
import { truckStatusLabel } from "@/utils/trucks/truckDisplay";

export const truckColumns = createCrudColumns<Truck>(
  "trucks",
  [
    {
      dataIndex: "number",
      titleKey: "trucks.columns.truck",
      sorter: true,
      width: 190,
      render: (_, truck) => <TruckCell truck={truck} />,
    },
    {
      dataIndex: "type",
      titleKey: "trucks.columns.body",
      sorter: true,
      width: 190,
      render: (_, truck) => <TruckBodyCell truck={truck} />,
    },
    {
      dataIndex: "mainDriverName",
      titleKey: "trucks.columns.drivers",
      width: 200,
      render: (_, truck) => <TruckDriversCell truck={truck} />,
    },
    {
      dataIndex: "currentLocationLatitude",
      titleKey: "trucks.columns.place",
      width: 240,
      render: (_, truck) => <TruckPlaceCell truck={truck} />,
    },
    {
      dataIndex: "status",
      titleKey: "trucks.columns.status",
      sorter: true,
      status: subjectStatusTones.trucks,
      statusLabel: truckStatusLabel,
      width: 140,
    },
  ],
  { renderActions: null },
);

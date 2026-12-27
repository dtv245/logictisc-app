/** Cột của danh sách tài xế. Tình trạng, xe, ca làm và giấy tờ lấy từ `useDriverBoard`, không có trong bản ghi. */
import type { BaseRecord } from "@refinedev/core";

import { createCrudColumns } from "@/components/crud/crudColumns";
import {
  DriverAvailabilityCell,
  DriverCell,
  DriverPaperCell,
  DriverPlaceCell,
  DriverTodayCell,
  DriverVehicleCell,
} from "@/components/drivers/DriverListCells";
import type { useDriverBoard } from "@/hooks/drivers/useDriverBoard";
import type { DriverDirectoryItem } from "@/types/drivers/driver-profile.types";

export type DriverListRow = BaseRecord
  & DriverDirectoryItem
  & { availability?: never; paper?: never; place?: never; today?: never; vehicle?: never };

export const driverColumns = (board: ReturnType<typeof useDriverBoard>) =>
  createCrudColumns<DriverListRow>(
    "drivers",
    [
      {
        dataIndex: "lastName",
        titleKey: "drivers.columns.driver",
        sorter: true,
        width: 240,
        render: (_, driver) => <DriverCell driver={driver} />,
      },
      {
        dataIndex: "availability",
        titleKey: "drivers.columns.availability",
        width: 120,
        render: (_, { id }) => <DriverAvailabilityCell availability={board.availabilityOf(id)} />,
      },
      {
        dataIndex: "vehicle",
        titleKey: "drivers.columns.vehicle",
        width: 160,
        render: (_, { id }) => <DriverVehicleCell assigned={board.vehicleOf(id)} />,
      },
      {
        dataIndex: "place",
        titleKey: "drivers.columns.place",
        width: 210,
        render: (_, { id }) => <DriverPlaceCell assigned={board.vehicleOf(id)} />,
      },
      {
        dataIndex: "today",
        titleKey: "drivers.columns.today",
        width: 160,
        render: (_, { id }) => <DriverTodayCell day={board.dayOf(id)} />,
      },
      {
        dataIndex: "paper",
        titleKey: "drivers.columns.paper",
        width: 180,
        render: (_, { id }) => <DriverPaperCell isKnown={board.isPapersKnown} paper={board.paperOf(id)} />,
      },
    ],
    { renderActions: null },
  );

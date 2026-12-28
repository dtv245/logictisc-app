/** Cột của danh sách chuyến xe. */
import { createCrudColumns } from "@/components/crud/crudColumns";
import {
  DispatchedCell,
  DistanceCell,
  EmptyDistanceCell,
  OpenTripLink,
  TripNumberCell,
} from "@/components/trips/TripListCells";
import type { Trip } from "@/types/trips/trip.types";
import { subjectStatusTones } from "@/utils/status/statusTone";
import { getTripStatusLabel } from "@/utils/trips/tripDisplay";

export const tripColumns = createCrudColumns<Trip>(
  "trips",
  [
    {
      dataIndex: "number",
      titleKey: "tripList.columns.trip",
      sorter: true,
      width: 220,
      render: (_, trip) => <TripNumberCell trip={trip} />,
    },
    {
      dataIndex: "truckNumber",
      titleKey: "tripList.columns.truck",
      width: 140,
    },
    {
      dataIndex: "dispatchedAt",
      titleKey: "tripList.columns.dispatched",
      width: 130,
      render: (_, trip) => <DispatchedCell trip={trip} />,
    },
    {
      dataIndex: "totalDistance",
      titleKey: "tripList.columns.distance",
      sorter: true,
      numeric: true,
      width: 130,
      render: (_, trip) => <DistanceCell trip={trip} />,
    },
    {
      dataIndex: "emptyMiles",
      titleKey: "tripList.columns.emptyDistance",
      numeric: true,
      width: 110,
      render: (_, trip) => <EmptyDistanceCell trip={trip} />,
    },
    {
      dataIndex: "status",
      titleKey: "tripList.columns.status",
      status: subjectStatusTones.trips,
      statusLabel: getTripStatusLabel,
      sorter: true,
      width: 160,
    },
  ],
  {
    actionsWidth: 90,
    fixedActions: "right",
    renderActions: (trip) => <OpenTripLink trip={trip} />,
  },
);

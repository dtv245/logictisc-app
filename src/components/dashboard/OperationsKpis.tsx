/** Sáu ô số của tab vận hành. Người không được đọc chuyến hay tài xế thì không thấy ô tương ứng. */
import {
  AlertOutlined,
  CarOutlined,
  InboxOutlined,
  NodeIndexOutlined,
  SafetyCertificateOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { KpiCards, type Kpi } from "@/components/dashboard/KpiCards";
import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { loadShowPath, recordPath, routes } from "@/constants/routes";
import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import { EXPIRING_DAYS, type OperationsToday } from "@/hooks/dashboard/useOperationsToday";
import { isStatus } from "@/utils/status/statusMatch";
import { countFleet } from "@/utils/tms-flow/fleet";

export const OperationsKpis = ({ data }: { data: OperationsToday }) => {
  const { t } = useTranslation();
  const { duration, number } = useOverviewFormat();
  const text = (key: string, values?: Record<string, unknown>) => t(`overview.kpi.${key}`, values);
  const { can, expiring, fleet, incidents, loads, trips } = data;

  const open = (loads.snapshot?.shipments ?? []).filter(({ status }) => status !== "delivered" && status !== "cancelled");
  const waiting = open.filter(({ status }) => status === "open").length;
  const planned = trips.items.filter(({ trip }) => isStatus(trip.status, "planned")).length;
  const late = trips.items.filter(({ situation }) => situation.lateMinutes !== null);
  const [firstLate] = late;
  const counts = countFleet(fleet.vehicles);
  const incidentLoads = new Set(incidents.items.map(({ load }) => load.id));

  const items: (Kpi | null)[] = [
    {
      icon: <InboxOutlined />,
      key: "open",
      label: text("open"),
      state: loads.state,
      sub: text("openSub", { assigned: open.length - waiting, waiting }),
      to: routes.resources.loads.list,
      tone: "processing",
      value: number(open.length),
    },
    can.trips
      ? {
          icon: <NodeIndexOutlined />,
          key: "trips",
          label: text("trips"),
          state: trips.state,
          sub: text("tripsSub", { planned, running: trips.items.length - planned }),
          to: routes.resources.trips.list,
          tone: "moving",
          value: number(trips.items.length),
        }
      : null,
    can.trips
      ? {
          icon: <AlertOutlined />,
          isAlarming: late.length > 0,
          key: "late",
          label: text("late"),
          state: trips.state,
          sub: firstLate
            ? text("lateSub", { duration: duration(firstLate.situation.lateMinutes ?? 0), number: firstLate.trip.number })
            : text("lateNone"),
          to: firstLate ? recordPath(routes.resources.trips.show, String(firstLate.trip.id)) : routes.resources.trips.list,
          tone: late.length > 0 ? "error" : "neutral",
          value: number(late.length),
        }
      : null,
    can.trucks
      ? {
          icon: <CarOutlined />,
          key: "ready",
          label: text("ready"),
          state: fleet.state,
          sub: text("readySub", { running: counts.running, stopped: counts.stopped }),
          to: `${routes.tmsFlow.liveTracking}?vehicleFilter=free`,
          tone: "success",
          unit: text("readyOf", { total: counts.all }),
          value: number(counts.free),
        }
      : null,
    {
      icon: <WarningOutlined />,
      isAlarming: incidents.items.length > 0,
      key: "incidents",
      label: text("incidents"),
      state: incidents.state,
      sub: incidentLoads.size > 0 ? text("incidentsSub", { count: incidentLoads.size }) : text("incidentsNone"),
      to: incidents.items[0] ? loadShowPath(incidents.items[0].load.id, "exceptions") : undefined,
      tone: incidents.items.length > 0 ? "urgent" : "neutral",
      value: `${number(incidents.items.length)}${incidents.hasMore ? "+" : ""}`,
    },
    can.drivers
      ? {
          icon: <SafetyCertificateOutlined />,
          key: "expiring",
          label: text("expiring"),
          state: expiring.state,
          sub: text("expiringSub", { days: EXPIRING_DAYS }),
          to: driverProfileRoutes.expiring,
          tone: expiring.total > 0 ? "warning" : "neutral",
          value: number(expiring.total),
        }
      : null,
  ];

  return <KpiCards items={items.filter((item): item is Kpi => item !== null)} />;
};

/** Các thẻ của Tổng quan, việc phải làm trước nằm trên. */
import { DriversTodayCard } from "@/components/dashboard/DriversTodayCard";
import { FleetMapCard } from "@/components/dashboard/FleetMapCard";
import { LoadStatusCard } from "@/components/dashboard/LoadStatusCard";
import { OperationsKpis } from "@/components/dashboard/OperationsKpis";
import { TaskListCard } from "@/components/dashboard/TaskListCard";
import { TodayTripsCard } from "@/components/dashboard/TodayTripsCard";
import { TruckScheduleCard } from "@/components/dashboard/TruckScheduleCard";
import { WaitingLoadsCard } from "@/components/dashboard/WaitingLoadsCard";
import { ActivityCard, ExpiringCard, IncidentsCard } from "@/components/dashboard/WatchCards";
import type { OperationsToday } from "@/hooks/dashboard/useOperationsToday";
import { useFleetRoutes } from "@/hooks/tms-flow/useFleetRoutes";

export const OperationsTab = ({ data }: { data: OperationsToday }) => {
  const { can, drivers, expiring, fleet, incidents, loads, notifications, now, schedule, suggestions, trips, waiting } = data;
  const routes = useFleetRoutes(fleet.vehicles);

  return (
    <div className="overview-grid">
      <OperationsKpis data={data} />
      {can.trucks ? <FleetMapCard routes={routes} state={fleet.state} vehicles={fleet.vehicles} /> : null}
      <TaskListCard isIncomplete={data.tasksIncomplete} state={data.tasksState} tasks={data.tasks} />
      {can.trips ? (
        <TodayTripsCard
          loads={loads.byId}
          routes={routes}
          state={trips.state}
          trips={trips.items}
          vehicles={fleet.vehicles}
        />
      ) : null}
      {can.trips && can.trucks ? <TruckScheduleCard now={now} schedule={schedule} state={fleet.state} /> : null}
      <div className="overview-stack">
        <IncidentsCard hasMore={incidents.hasMore} items={incidents.items} now={now} state={incidents.state} />
        {can.drivers ? <ExpiringCard items={expiring.items} state={expiring.state} /> : null}
      </div>
      <WaitingLoadsCard
        now={now}
        state={waiting.state}
        suggestions={suggestions}
        total={waiting.total}
        waiting={waiting.items}
      />
      <LoadStatusCard snapshot={loads.snapshot} state={loads.state} />
      {can.attendance ? (
        <DriversTodayCard
          canOpenDrivers={can.drivers}
          drivers={drivers.items}
          state={drivers.state}
          total={drivers.total}
        />
      ) : null}
      {can.notifications ? <ActivityCard items={notifications.items} now={now} state={notifications.state} /> : null}
    </div>
  );
};

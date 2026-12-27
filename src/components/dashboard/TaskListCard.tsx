/** Việc cần làm trong ca: mỗi dòng đúng một nút dẫn tới chỗ xử lý, việc gấp nhất đứng đầu. */
import {
  AlertOutlined,
  ClockCircleOutlined,
  FieldTimeOutlined,
  InboxOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
  CarOutlined,
} from "@ant-design/icons";
import { Alert, Button, Empty, Typography } from "antd";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { OverviewCard } from "@/components/dashboard/OverviewCard";
import { OverviewRow } from "@/components/dashboard/OverviewRow";
import { LinkButton } from "@/components/ui/LinkButton";
import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { loadShowPath, recordPath, routes } from "@/constants/routes";
import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import type { CardState, OverviewTask } from "@/types/dashboard/overview.types";

/** Vừa bằng chiều cao của bản đồ bên cạnh. */
const VISIBLE_TASKS = 9;
/** Tên đơn ghi đủ trong một dòng, phần còn lại ghi thành số lượng. */
const NAMED_LOADS = 3;

interface TaskText {
  action: string;
  icon: ReactNode;
  isAi?: boolean;
  isPrimary?: boolean;
  sub: string;
  title: string;
  to: string;
}

const dispatchPath = (loadId: string) => `${routes.tmsFlow.dispatch}?shipment=${encodeURIComponent(loadId)}`;

const useTaskText = () => {
  const { t } = useTranslation();
  const { clock, date, days, duration, stopName, stopTime } = useOverviewFormat();

  return (task: OverviewTask): TaskText => {
    const text = (key: string, values?: Record<string, unknown>) => t(`overview.tasks.${task.kind}.${key}`, values);
    switch (task.kind) {
      case "lateTrip": {
        const { situation, trip } = task.vehicle;
        const { lateMinutes, nextEta, nextStop } = situation;
        const appointment = nextStop ? stopTime(nextStop) : "";
        const values = {
          appointment,
          eta: nextEta?.eta ? clock(nextEta.eta) : "",
          stop: nextStop ? stopName(nextStop) : "",
        };
        return {
          action: text("action"),
          icon: <AlertOutlined />,
          sub: text(appointment ? "sub" : "subNoAppointment", values),
          title: text("title", { duration: duration(lateMinutes ?? 0), number: trip?.number }),
          to: recordPath(routes.resources.trips.show, String(trip?.id)),
        };
      }
      case "waitingLoads": {
        const { hasSuggestion, loads, minutesToPickup } = task;
        const named = loads.slice(0, NAMED_LOADS).map(({ number }) => number).join(", ");
        const rest = loads.length - NAMED_LOADS;
        const time = text(minutesToPickup < 0 ? "over" : "left", { duration: duration(minutesToPickup) });
        return {
          action: text(hasSuggestion ? "approve" : "action"),
          icon: <ClockCircleOutlined />,
          isAi: hasSuggestion,
          isPrimary: true,
          sub: hasSuggestion ? text("suggested", { time }) : time,
          title: text("title", { numbers: rest > 0 ? text("more", { count: rest, numbers: named }) : named }),
          to: dispatchPath(loads[0].id),
        };
      }
      case "overdueLoad": {
        const { load, minutes, overdue } = task;
        return {
          action: text("action"),
          icon: <AlertOutlined />,
          sub: load.customerName ?? "",
          title: text(overdue, { duration: duration(minutes), number: load.number }),
          to: loadShowPath(load.id),
        };
      }
      case "missingWeight":
        return {
          action: text("action"),
          icon: <InboxOutlined />,
          sub: text("sub"),
          title: text("title", { number: task.load.number }),
          to: recordPath(routes.resources.loads.edit, task.load.id),
        };
      case "suggestion": {
        const { load, suggestion } = task;
        return {
          action: text("action"),
          icon: <CarOutlined />,
          isAi: true,
          sub: [suggestion.truckNumber, suggestion.driverName].filter(Boolean).join(", "),
          title: text("title", { number: load.number }),
          to: dispatchPath(load.id),
        };
      }
      case "expiring": {
        const { daysUntilExpiry, driverId, driverName, expiryDate, type } = task.item;
        const values = { duration: days(daysUntilExpiry), name: driverName, type: t(`driverProfile.expiring.types.${type}`) };
        return {
          action: text("action"),
          icon: <SafetyCertificateOutlined />,
          sub: text("sub", { date: date(expiryDate) }),
          title: text(daysUntilExpiry <= 0 ? "expired" : "title", values),
          to: recordPath(routes.resources.drivers.show, driverId),
        };
      }
      case "openShift": {
        const { activeShiftCheckInAt, driverName } = task.row;
        return {
          action: text("action"),
          icon: <FieldTimeOutlined />,
          sub: text("sub", { time: activeShiftCheckInAt ? clock(activeShiftCheckInAt) : "" }),
          title: text("title", { name: driverName }),
          to: driverProfileRoutes.attendance,
        };
      }
    }
  };
};

interface TaskListCardProps {
  isIncomplete: boolean;
  state: CardState;
  tasks: readonly OverviewTask[];
}

export const TaskListCard = ({ isIncomplete, state, tasks }: TaskListCardProps) => {
  const { t } = useTranslation();
  const describe = useTaskText();
  const [isExpanded, setIsExpanded] = useState(false);
  const rest = tasks.length - VISIBLE_TASKS;
  const rows = (isExpanded ? tasks : tasks.slice(0, VISIBLE_TASKS)).map((task) => ({ task, text: describe(task) }));

  return (
    <OverviewCard
      extra={rows.some(({ text }) => text.isAi) ? (
        <Typography.Text type="secondary"><RobotOutlined /> {t("overview.tasks.ai")}</Typography.Text>
      ) : null}
      state={state}
      title={t("overview.tasks.title")}
    >
      {isIncomplete ? (
        <Alert className="overview-card__state" message={t("overview.tasks.incomplete")} showIcon type="warning" />
      ) : null}
      {rows.length === 0 && !isIncomplete ? (
        <Empty className="overview-card__state" description={t("overview.tasks.empty")} image={Empty.PRESENTED_IMAGE_SIMPLE}>
          <LinkButton to={routes.resources.loads.create}>{t("overview.create")}</LinkButton>
        </Empty>
      ) : (
        <ul className="overview-rows">
          {rows.map(({ task, text }) => (
            <OverviewRow
              end={<LinkButton size="small" to={text.to} type={text.isPrimary ? "primary" : "default"}>{text.action}</LinkButton>}
              icon={text.icon}
              key={task.key}
              sub={text.isAi ? (
                <><RobotOutlined aria-label={t("overview.tasks.aiLabel")} role="img" /> {text.sub}</>
              ) : text.sub}
              title={<strong>{text.title}</strong>}
              tone={task.tone}
            />
          ))}
        </ul>
      )}
      {rest > 0 ? (
        <Button block onClick={() => setIsExpanded(!isExpanded)} type="link">
          {isExpanded ? t("overview.tasks.less") : t("overview.tasks.more", { count: rest })}
        </Button>
      ) : null}
    </OverviewCard>
  );
};

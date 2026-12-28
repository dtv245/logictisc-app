/** Màn đầu khi mở app trong Lark trên điện thoại: bốn con số và danh sách việc, mỗi việc một nút. */
import { Alert, Empty } from "antd";
import { useTranslation } from "react-i18next";

import { OverviewCard } from "@/components/dashboard/OverviewCard";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCards, type Stat } from "@/components/ui/StatCards";
import { StatusTag } from "@/components/ui/StatusTag";
import { routes } from "@/constants/routes";
import { useOperationsToday } from "@/hooks/dashboard/useOperationsToday";
import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import { useTaskText } from "@/hooks/dashboard/useTaskText";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import type { CardState } from "@/types/dashboard/overview.types";
import { isStatus } from "@/utils/status/statusMatch";

const TITLE_ID = "phone-tasks-title";

export const PhoneTasks = () => {
  const { i18n, t } = useTranslation();
  const { dayInSentence, number, time } = useOverviewFormat();
  const describe = useTaskText();
  const { data: user } = useCurrentUser();
  const data = useOperationsToday();
  const { can, isStale, loadedAt, now, tasks, tasksIncomplete, tasksState, trips, waiting } = data;
  const text = (key: string, values?: Record<string, unknown>) => t(`larkShell.${key}`, values);

  const late = trips.items.filter(({ situation }) => situation.lateMinutes !== null).length;
  const running = trips.items.filter(({ trip }) => !isStatus(trip.status, "planned")).length;
  const stat = (key: string, value: number, state: CardState, rest: Partial<Stat>): Stat => ({
    hasError: Boolean(state.error),
    isLoading: state.isLoading,
    key,
    label: text(`stats.${key}`),
    onRetry: state.refetch,
    value: number(value),
    ...rest,
  });
  const stats: Stat[] = [
    stat("waiting", waiting.total, waiting.state, { to: routes.tmsFlow.dispatch }),
    ...(can.trips
      ? [
          stat("late", late, trips.state, { to: routes.resources.trips.list, ...(late > 0 ? { tone: "error" as const } : {}) }),
          stat("running", running, trips.state, { to: routes.resources.trips.list }),
        ]
      : []),
    // Backend chưa đếm được đơn thiếu POD nên để trống, không ghi 0.
    { key: "missingPod", label: text("stats.missingPod"), sub: text("stats.noFigure"), value: null },
  ];

  const name = user?.name?.trim() ?? "";
  const greeted = i18n.language.startsWith("vi") ? name.split(/\s+/u).at(-1) : name;
  /** Nguồn việc còn thiếu thì chưa được nói là không có việc gấp. */
  const greeting = () => {
    if (tasksState.isLoading || tasksState.error || (tasksIncomplete && tasks.length === 0)) return undefined;
    return text(tasks.length > 0 ? "greeting" : "greetingNone", { count: tasks.length, name: greeted });
  };

  return (
    <main aria-labelledby={TITLE_ID} className="resource-list-page phone-tasks">
      <PageHeader
        id={TITLE_ID}
        showTitle
        summary={greeting()}
        title={text("today", { day: dayInSentence(now) })}
      />
      {isStale ? <Alert message={t("overview.stale", { time: time(loadedAt) })} showIcon type="warning" /> : null}
      <StatCards items={stats} />
      <OverviewCard size="full" state={tasksState} title={text("myTasks")}>
        {tasksIncomplete ? (
          <Alert className="overview-card__state" message={t("overview.tasks.incomplete")} showIcon type="warning" />
        ) : null}
        {tasks.length === 0 && !tasksIncomplete ? (
          <Empty className="overview-card__state" description={t("overview.tasks.empty")} image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          <ul className="overview-rows">
            {tasks.map((task) => {
              const { action, sub, title, to } = describe(task);
              return (
                <li className="overview-row" key={task.key}>
                  <div className="overview-row__text">
                    <div className="phone-tasks__title">
                      <StatusTag label={text(`tags.${task.kind}`)} tone={task.tone} />
                      <strong>{title}</strong>
                    </div>
                    <span className="phone-tasks__sub">{sub}</span>
                  </div>
                  <LinkButton to={to}>{action}</LinkButton>
                </li>
              );
            })}
          </ul>
        )}
      </OverviewCard>
    </main>
  );
};

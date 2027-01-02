/** Việc cần làm trong ca: mỗi dòng đúng một nút dẫn tới chỗ xử lý, việc gấp nhất đứng đầu. */
import { Alert, Button, Empty, Typography } from "antd";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";

import { OverviewCard } from "@/components/dashboard/OverviewCard";
import { OverviewRow } from "@/components/dashboard/OverviewRow";
import { LinkButton } from "@/components/ui/LinkButton";
import { routes } from "@/constants/routes";
import { useTaskText } from "@/hooks/dashboard/useTaskText";
import type { CardState, OverviewTask } from "@/types/dashboard/overview.types";
import { drawerLocationState } from "@/utils/router/backgroundLocation";

/** Vừa bằng chiều cao của bản đồ bên cạnh. */
const VISIBLE_TASKS = 7;

interface TaskListCardProps {
  isIncomplete: boolean;
  state: CardState;
  tasks: readonly OverviewTask[];
}

export const TaskListCard = ({ isIncomplete, state, tasks }: TaskListCardProps) => {
  const { t } = useTranslation();
  const location = useLocation();
  const describe = useTaskText();
  const [isExpanded, setIsExpanded] = useState(false);
  const rest = tasks.length - VISIBLE_TASKS;
  const rows = (isExpanded ? tasks : tasks.slice(0, VISIBLE_TASKS)).map((task) => ({ task, text: describe(task) }));

  return (
    <OverviewCard
      extra={rows.some(({ text }) => text.isAi) ? (
        <Typography.Text type="secondary"><Sparkles size={14} /> {t("overview.tasks.ai")}</Typography.Text>
      ) : null}
      state={state}
      title={t("overview.tasks.title")}
    >
      {isIncomplete ? (
        <Alert className="overview-card__state" message={t("overview.tasks.incomplete")} showIcon type="warning" />
      ) : null}
      {rows.length === 0 && !isIncomplete ? (
        <Empty className="overview-card__state" description={t("overview.tasks.empty")} image={Empty.PRESENTED_IMAGE_SIMPLE}>
          <LinkButton state={drawerLocationState(location)} to={routes.resources.loads.create}>
            {t("overview.create")}
          </LinkButton>
        </Empty>
      ) : (
        <ul className="overview-rows">
          {rows.map(({ task, text }) => (
            <OverviewRow
              end={
                <LinkButton
                  size="small"
                  state={text.to.startsWith("/loads/edit/") ? drawerLocationState(location) : undefined}
                  to={text.to}
                  type={text.isPrimary ? "primary" : "default"}
                >
                  {text.action}
                </LinkButton>
              }
              icon={text.icon}
              key={task.key}
              sub={text.isAi ? (
                <><Sparkles size={14} aria-label={t("overview.tasks.aiLabel")} role="img" /> {text.sub}</>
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

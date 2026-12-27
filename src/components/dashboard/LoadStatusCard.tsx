/** Số đơn theo từng trạng thái; bấm một thanh mở danh sách đơn đã lọc đúng trạng thái đó. */
import { theme, Typography } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { OverviewCard } from "@/components/dashboard/OverviewCard";
import { routes } from "@/constants/routes";
import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import type { TmsLoadsSnapshot } from "@/hooks/tms-flow/useTmsQueries";
import type { CardState } from "@/types/dashboard/overview.types";
import { loadStatusLabel } from "@/utils/loads/loadStatusLabel";
import { statusColors } from "@/utils/statusPalette";
import { statusTone } from "@/utils/statusTone";

const STATUSES = [
  "DRAFT", "OPEN", "ASSIGNED", "DISPATCHED", "PICKED_UP", "IN_TRANSIT", "DELIVERED", "COMPLETED", "CANCELLED",
];

const listPath = (status: string) => {
  const filter = { "filters[0][field]": "status", "filters[0][operator]": "eq", "filters[0][value]": status };
  return `${routes.resources.loads.list}?${new URLSearchParams(filter)}`;
};

export const LoadStatusCard = ({ snapshot, state }: { snapshot?: TmsLoadsSnapshot; state: CardState }) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const { number } = useOverviewFormat();

  const counts = new Map(STATUSES.map((status) => [status, 0]));
  for (const { status } of snapshot?.collection.items ?? []) {
    const key = status.toUpperCase();
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const shown = snapshot?.collection.items.length ?? 0;
  const total = snapshot?.collection.totalItems ?? 0;
  const max = Math.max(1, ...counts.values());

  return (
    <OverviewCard
      empty={t("overview.loads.empty")}
      extra={shown > 0 ? (
        <Typography.Text type="secondary">
          {snapshot?.collection.truncated
            ? t("overview.loads.partial", { shown: number(shown), total: number(total) })
            : t("overview.loads.total", { count: shown })}
        </Typography.Text>
      ) : null}
      isEmpty={shown === 0}
      state={state}
      title={t("overview.loads.title")}
    >
      <ul className="overview-statuses">
        {[...counts].map(([status, count]) => (
          <li key={status}>
            <Link to={listPath(status)}>
              <span>{loadStatusLabel(status, t)}</span>
              <span aria-hidden="true" className="overview-statuses__track">
                {count > 0 ? (
                  <span
                    style={{
                      background: statusColors(statusTone(status, "loads"), token).text,
                      width: `${Math.max(3, (count / max) * 100)}%`,
                    }}
                  />
                ) : null}
              </span>
              <strong>{number(count)}</strong>
            </Link>
          </li>
        ))}
      </ul>
    </OverviewCard>
  );
};

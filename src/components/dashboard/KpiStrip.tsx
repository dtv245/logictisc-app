import React from "react";
import { Link } from "react-router-dom";
import { Button, Skeleton } from "antd";
import { AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { KpiItemProps } from "@/types/dashboard/primitives.types";
import { DeltaPill, Pill } from "@/components/dashboard/primitives/Pill";
import "./KpiStrip.scss";

export const KpiItem: React.FC<KpiItemProps> = ({
  label,
  value,
  delta,
  tag,
  context,
  href,
  onRetry,
  state = "ready",
  unit,
}) => {
  const { i18n, t } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "vi";
  const isAlert =
    value !== null &&
    value > 0 &&
    (label === t("dashboard.opsView.kpi.atRisk") ||
      label === t("dashboard.opsView.kpi.exceptions"));
  const isAssignableVehicles = label === t("dashboard.opsView.kpi.assignableVehicles");

  const content = (
    <div
      className={`ops-kpi-item ops-kpi-item--${state}${isAlert ? " ops-kpi-item--alert" : ""}`}
    >
      <div className="ops-kpi-item__header">
        <span className="ops-kpi-item__label">{label}</span>
      </div>

      <div className="ops-kpi-item__body">
        {state === "loading" ? (
          <Skeleton.Input active size="small" style={{ width: 76, height: 34 }} />
        ) : state === "error" ? (
          <div className="ops-kpi-item__error" title={t("dashboard.opsView.kpi.loadError")}>
            <AlertCircle aria-hidden="true" size={16} />
            <span>{t("dashboard.opsView.kpi.error")}</span>
            {onRetry ? (
              <Button
                aria-label={t("actions.retry")}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  onRetry();
                }}
                size="small"
                type="link"
              >
                {t("actions.retry")}
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="ops-kpi-item__value-row">
            <span className="ops-kpi-item__value">
              {value !== null && value !== undefined
                ? `${value.toLocaleString(locale)}${unit ? ` ${unit}` : ""}`
                : "—"}
            </span>
            {delta ? <DeltaPill text={delta.text} tone={delta.tone} /> : null}
            {tag ? (
              <Pill className="ops-kpi-item__tag" tone={tag.tone}>
                {tag.text}
              </Pill>
            ) : null}
          </div>
        )}
      </div>

      {context ? (
        <div className="ops-kpi-item__context" title={context}>
          {context}
        </div>
      ) : isAssignableVehicles ? (
        <div className="ops-kpi-item__context">
          {t("dashboard.opsView.kpi.unavailable")} ·{" "}
          <Link to={href ?? "/trucks"}>Cập nhật đội xe</Link>
        </div>
      ) : state === "unavailable" ? (
        <div className="ops-kpi-item__context">{t("dashboard.opsView.kpi.unavailable")}</div>
      ) : null}
    </div>
  );

  return href && !isAssignableVehicles ? (
    <Link className="ops-kpi-item-link" to={href}>
      {content}
    </Link>
  ) : (
    content
  );
};

export interface KpiStripProps {
  items: KpiItemProps[];
  className?: string;
  onRetry?: () => void;
}

export const KpiStrip: React.FC<KpiStripProps> = ({
  items,
  className = "",
  onRetry,
}) => (
  <div className={`ops-kpi-strip ${className}`.trim()}>
    {items.map((item) => (
      <KpiItem
        key={item.label}
        {...item}
        {...(item.state === "error" && onRetry ? { onRetry } : {})}
      />
    ))}
  </div>
);

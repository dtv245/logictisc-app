import React, { memo, useEffect, useMemo, useState } from "react";
import { Button, Tooltip } from "antd";
import { Plus } from "lucide-react";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useCurrentTenant } from "@/hooks/useCurrentTenant";
import { routes } from "@/constants/routes";
import "./DashboardHeader.scss";

export interface DashboardHeaderProps {
  monitoringCount?: number;
  approvalsCount?: number;
  onRefresh?: () => void;
  className?: string;
}

const AiOrbIcon: React.FC = () => (
  <svg
    aria-hidden="true"
    className="ops-dashboard-header__ai-orb"
    fill="none"
    height="24"
    viewBox="0 0 24 24"
    width="24"
  >
    <circle cx="12" cy="12" fill="#12131a" r="12" />
    <circle
      cx="12"
      cy="12"
      r="6.2"
      stroke="url(#ops-ai-orb-ring)"
      strokeWidth="2.4"
    />
    <circle cx="15.8" cy="8.2" fill="#facc15" r="1.4" />
    <defs>
      <linearGradient id="ops-ai-orb-ring" x1="5" x2="19" y1="6" y2="18">
        <stop offset="0%" stopColor="#a78bfa" />
        <stop offset="55%" stopColor="#6366f1" />
        <stop offset="100%" stopColor="#38bdf8" />
      </linearGradient>
    </defs>
  </svg>
);

const HelpFilledIcon: React.FC = () => (
  <svg
    aria-hidden="true"
    fill="none"
    height="18"
    viewBox="0 0 20 20"
    width="18"
  >
    <circle cx="10" cy="10" fill="currentColor" r="8.5" />
    <path
      d="M8.1 7.65a2.05 2.05 0 0 1 3.92.82c0 1.24-1.36 1.62-1.82 2.13-.18.2-.22.42-.22.8"
      stroke="#ffffff"
      strokeLinecap="round"
      strokeWidth="1.65"
    />
    <circle cx="10" cy="14.1" fill="#ffffff" r="1" />
  </svg>
);

export const DashboardHeader: React.FC<DashboardHeaderProps> = memo(({
  monitoringCount,
  approvalsCount,
  className = "",
}) => {
  const navigate = useNavigate();
  const { i18n, t } = useTranslation();
  const currentUser = useCurrentUser();
  const { tenant } = useCurrentTenant();
  const [now, setNow] = useState(() => dayjs());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(dayjs()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const { greeting, dateFormatted } = useMemo(() => {
    const locale = i18n.resolvedLanguage || i18n.language || "vi";
    const hour = now.hour();
    let g = t("dashboard.opsView.greeting.morning");
    if (hour >= 12 && hour < 18) {
      g = t("dashboard.opsView.greeting.afternoon");
    } else if (hour >= 18) {
      g = t("dashboard.opsView.greeting.evening");
    }

    const datePart = new Intl.DateTimeFormat(locale, {
      weekday: "long",
      month: "long",
      day: "numeric",
    }).format(now.toDate());

    const timePart = new Intl.DateTimeFormat(locale, {
      hour: "2-digit",
      minute: "2-digit",
    }).format(now.toDate());

    return { greeting: g, dateFormatted: `${datePart} · ${timePart}` };
  }, [i18n.language, i18n.resolvedLanguage, now, t]);

  const userName = currentUser.data?.name?.trim()
    || currentUser.data?.email?.split("@")[0]
    || t("dashboard.opsView.greeting.nameFallback");

  const monitoringPillParts = useMemo(() => {
    if (monitoringCount === undefined || approvalsCount === undefined) {
      return null;
    }
    const raw = t("dashboard.opsView.aiMonitoring", {
      monitoring: monitoringCount.toLocaleString(i18n.resolvedLanguage || i18n.language || "vi"),
      approvals: approvalsCount,
    });
    const segments = raw.split(/\s*[·|]\s*/);
    if (segments.length >= 2) {
      return { primary: segments[0], accent: segments.slice(1).join(" · ") };
    }
    return { primary: raw, accent: null };
  }, [approvalsCount, i18n.language, i18n.resolvedLanguage, monitoringCount, t]);

  return (
    <header className={`ops-dashboard-header ${className}`.trim()}>
      {/* 1. Greeting Block */}
      <div className="ops-dashboard-header__greeting">
        <div className="ops-dashboard-header__date">{dateFormatted}</div>
        <h1 className="ops-dashboard-header__title">
          {greeting}, {userName}
        </h1>
        <p className="ops-dashboard-header__subtitle">
          {tenant?.tenantName ? `${tenant.tenantName} · ` : ""}
          {t("dashboard.opsView.subtitle")}
        </p>
      </div>

      {/* 2. Right Controls: AI Monitoring Pill -> Primary CTA -> Help. Tìm nhanh và chuông nằm ở đầu trang chung. */}
      <div className="ops-dashboard-header__controls">
        <button
          className="ops-dashboard-header__pill"
          onClick={() => navigate(routes.tmsFlow.approvals)}
          type="button"
        >
          <AiOrbIcon />
          {monitoringPillParts ? (
            <span className="ops-dashboard-header__pill-text">
              <span className="ops-dashboard-header__pill-primary">
                {monitoringPillParts.primary}
              </span>
              {monitoringPillParts.accent ? (
                <>
                  <span aria-hidden="true" className="ops-dashboard-header__pill-divider" />
                  <span className="ops-dashboard-header__pill-accent">
                    {monitoringPillParts.accent}
                  </span>
                </>
              ) : null}
            </span>
          ) : (
            <span className="ops-dashboard-header__pill-primary">
              {t("dashboard.opsView.aiOpen")}
            </span>
          )}
        </button>

        <Button
          className="ops-btn-primary"
          icon={<Plus aria-hidden="true" size={16} strokeWidth={2.2} />}
          onClick={() => navigate(routes.resources.loads.create)}
          type="primary"
        >
          {t("dashboard.opsView.createLoad")}
        </Button>

        <div className="ops-dashboard-header__icon-group">
          <Tooltip title={t("dashboard.opsView.help")}>
            <button
              aria-label={t("dashboard.opsView.help")}
              className="ops-icon-btn"
              onClick={() => navigate(routes.diagnostics)}
              type="button"
            >
              <HelpFilledIcon />
            </button>
          </Tooltip>
        </div>
      </div>
    </header>
  );
});

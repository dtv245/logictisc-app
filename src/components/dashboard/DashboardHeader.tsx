import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import { Button, Input, Modal, Tooltip } from "antd";
import { Bell, Plus, Search } from "lucide-react";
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
  notificationsCount?: number;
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
  notificationsCount,
  className = "",
}) => {
  const navigate = useNavigate();
  const { i18n, t } = useTranslation();
  const currentUser = useCurrentUser();
  const { tenant } = useCurrentTenant();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [now, setNow] = useState(() => dayjs());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(dayjs()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleSearchShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };

    window.addEventListener("keydown", handleSearchShortcut);
    return () => window.removeEventListener("keydown", handleSearchShortcut);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", closeOnEscape, true);
    return () => window.removeEventListener("keydown", closeOnEscape, true);
  }, [searchOpen]);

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

  const shortcutLabel = useMemo(() => {
    if (typeof navigator !== "undefined" && /Mac|iPhone|iPad/i.test(navigator.platform)) {
      return "⌘K";
    }
    return "Ctrl K";
  }, []);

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

  const handleSearch = useCallback(
    (val: string) => {
      const search = val.trim();
      if (!search) return;
      setSearchOpen(false);
      const query = new URLSearchParams({
        current: "1",
        "filters[0][field]": "search",
        "filters[0][operator]": "contains",
        "filters[0][value]": search,
      });
      navigate(`${routes.resources.loads.list}?${query.toString()}`);
    },
    [navigate],
  );

  const badgeText =
    notificationsCount && notificationsCount > 99
      ? "99+"
      : notificationsCount && notificationsCount > 0
        ? String(notificationsCount)
        : null;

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

      {/* 2. Right Controls: Search -> AI Monitoring Pill -> Primary CTA -> Bell & Help */}
      <div className="ops-dashboard-header__controls">
        <button
          aria-haspopup="dialog"
          aria-keyshortcuts="Meta+K Control+K"
          aria-label={t("dashboard.opsView.searchLabel")}
          className="ops-dashboard-header__search-trigger"
          onClick={() => setSearchOpen(true)}
          type="button"
        >
          <Search aria-hidden="true" className="ops-dashboard-header__search-icon" size={15} />
          <span className="ops-dashboard-header__search-placeholder">
            {t("dashboard.opsView.searchLabel")}...
          </span>
          <kbd className="ops-dashboard-header__kbd">{shortcutLabel}</kbd>
        </button>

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
          <Tooltip title={t("navigation.items.notifications", "Thông báo")}>
            <button
              aria-label={t("navigation.items.notifications", "Thông báo")}
              className="ops-icon-btn"
              onClick={() => navigate(routes.resources.notifications.list)}
              type="button"
            >
              <Bell aria-hidden="true" fill="currentColor" size={17} />
              {badgeText ? (
                <span className="ops-icon-btn__badge" aria-label={badgeText}>
                  {badgeText}
                </span>
              ) : null}
            </button>
          </Tooltip>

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

      {/* Quick search modal */}
      <Modal
        footer={null}
        keyboard
        onCancel={() => setSearchOpen(false)}
        open={searchOpen}
        title={t("dashboard.opsView.searchTitle")}
        width={520}
      >
        <Input.Search
          allowClear
          autoFocus
          enterButton={t("dashboard.opsView.searchButton")}
          onChange={(e) => setSearchQuery(e.target.value)}
          onSearch={handleSearch}
          placeholder={t("dashboard.opsView.searchPlaceholder")}
          size="large"
          value={searchQuery}
        />
        <div style={{ marginTop: 12, fontSize: 12, color: "#64748b" }}>
          {t("dashboard.opsView.searchHelp")}
        </div>
      </Modal>
    </header>
  );
});

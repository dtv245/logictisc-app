/** Hàng ô số đầu trang chi tiết: tên, số và một dòng nói rõ số đó gồm những gì. */
import { Button, Card, Skeleton, theme } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import type { StatusTone } from "@/types/status.types";
import { EMPTY_VALUE_PLACEHOLDER } from "@/utils/formatters/display";
import { statusColors } from "@/utils/status/statusPalette";

export interface Stat {
  hasError?: boolean;
  isLoading?: boolean;
  key: string;
  label: string;
  onRetry?: () => void;
  sub?: ReactNode;
  to?: string;
  /** Màu của con số khi nó cần chú ý. */
  tone?: StatusTone;
  /** `null` là chưa có số, khác với 0. */
  value: string | null;
}

const StatBody = ({ hasError, isLoading, label, onRetry, sub, tone, value }: Omit<Stat, "key">) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  if (isLoading) return <Skeleton active paragraph={{ rows: 1 }} title={{ width: 80 }} />;
  return (
    <>
      <div className="stat-card__label">{label}</div>
      {hasError ? (
        <div className="stat-card__sub">
          {t("queryError.title")}{" "}
          <Button onClick={onRetry} size="small">{t("actions.retry")}</Button>
        </div>
      ) : (
        <>
          <div className="stat-card__value" style={tone && { color: statusColors(tone, token).text }}>{value ?? EMPTY_VALUE_PLACEHOLDER}</div>
          {sub ? <div className="stat-card__sub">{sub}</div> : null}
        </>
      )}
    </>
  );
};

export const StatCards = ({ items }: { items: readonly Stat[] }) => (
  <ul className="stat-cards">
    {items.map(({ key, ...item }) => {
      // Ô đang báo lỗi có nút riêng nên không bọc trong link.
      const to = item.hasError ? undefined : item.to;
      const card = <Card className="stat-card" hoverable={Boolean(to)}><StatBody {...item} /></Card>;
      return <li key={key}>{to ? <Link to={to}>{card}</Link> : card}</li>;
    })}
  </ul>
);

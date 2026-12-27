/** Hàng ô số đầu trang chi tiết: tên, số và một dòng nói rõ số đó gồm những gì. */
import { Button, Card, Skeleton } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { EMPTY_VALUE_PLACEHOLDER } from "@/utils/formatters/display";

export interface Stat {
  hasError?: boolean;
  isLoading?: boolean;
  key: string;
  label: string;
  onRetry?: () => void;
  sub?: ReactNode;
  to?: string;
  /** `null` là chưa có số, khác với 0. */
  value: string | null;
}

const StatBody = ({ hasError, isLoading, label, onRetry, sub, value }: Stat) => {
  const { t } = useTranslation();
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
          <div className="stat-card__value">{value ?? EMPTY_VALUE_PLACEHOLDER}</div>
          {sub ? <div className="stat-card__sub">{sub}</div> : null}
        </>
      )}
    </>
  );
};

export const StatCards = ({ items }: { items: readonly Stat[] }) => (
  <ul className="stat-cards">
    {items.map((item) => {
      // Ô đang báo lỗi có nút riêng nên không bọc trong link.
      const to = item.hasError ? undefined : item.to;
      const card = <Card className="stat-card" hoverable={Boolean(to)}><StatBody {...item} /></Card>;
      return <li key={item.key}>{to ? <Link to={to}>{card}</Link> : card}</li>;
    })}
  </ul>
);

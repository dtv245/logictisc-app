/** Hàng ô số đầu màn. Ô có địa chỉ thì cả ô là một link; dòng nhỏ cho biết số đó gồm những gì. */
import { ArrowDownOutlined, ArrowUpOutlined } from "@ant-design/icons";
import { Button, Card, Skeleton, theme } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { ToneIcon } from "@/components/dashboard/ToneIcon";
import type { CardState } from "@/types/dashboard/overview.types";
import type { StatusTone } from "@/types/status.types";
import { EMPTY_VALUE_PLACEHOLDER } from "@/utils/formatters/display";
import { statusColors } from "@/utils/status/statusPalette";

export interface Kpi {
  /** Tăng giảm so với kỳ trước; `isGood` quyết định màu, mũi tên quyết định chiều. */
  change?: { isGood: boolean; isUp: boolean; text: string };
  icon: ReactNode;
  /** Số này là chuyện xấu nên tô theo tông của ô. */
  isAlarming?: boolean;
  key: string;
  label: string;
  state: CardState;
  sub: ReactNode;
  to?: string;
  tone: StatusTone;
  unit?: string;
  /** `null` là chưa có số, khác với 0. */
  value: string | null;
}

const KpiBody = ({ item }: { item: Kpi }) => {
  const { change, icon, isAlarming, label, state, sub, tone, unit, value } = item;
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const changeColor = change ? statusColors(change.isGood ? "success" : "error", token).text : undefined;

  const figures = () => {
    if (state.isLoading) return <Skeleton active paragraph={{ rows: 1 }} title={{ width: 48 }} />;
    if (state.error) {
      return (
        <div className="overview-kpi__error">
          {t("overview.loadError")}
          <Button onClick={state.refetch} size="small">{t("actions.retry")}</Button>
        </div>
      );
    }
    return (
      <>
        <div className="overview-kpi__value" style={isAlarming ? { color: statusColors(tone, token).text } : undefined}>
          {value ?? EMPTY_VALUE_PLACEHOLDER}
          {unit && value !== null ? <small>{` ${unit}`}</small> : null}
        </div>
        <div className="overview-kpi__sub">
          {change ? (
            <span style={{ color: changeColor }}>
              {change.isUp ? <ArrowUpOutlined aria-hidden="true" /> : <ArrowDownOutlined aria-hidden="true" />}
              <span className="sr-only">{t(change.isUp ? "overview.business.up" : "overview.business.down")}</span>
              {` ${change.text} `}
            </span>
          ) : null}
          {sub}
        </div>
      </>
    );
  };

  return (
    <>
      <div className="overview-kpi__head">
        <span>{label}</span>
        <ToneIcon tone={tone}>{icon}</ToneIcon>
      </div>
      {figures()}
    </>
  );
};

export const KpiCards = ({ items }: { items: readonly Kpi[] }) => (
  <ul className="overview-kpis">
    {items.map((item) => {
      // Ô đang báo lỗi có nút riêng nên không bọc trong link.
      const to = item.state.error ? undefined : item.to;
      const card = <Card className="overview-kpi" hoverable={Boolean(to)}><KpiBody item={item} /></Card>;
      return <li key={item.key}>{to ? <Link to={to}>{card}</Link> : card}</li>;
    })}
  </ul>
);

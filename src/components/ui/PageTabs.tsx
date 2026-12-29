/** Hàng tab trên thanh đầu trang: chỉ đổi mục đang chọn, trang tự vẽ nội dung bên dưới. */
import { Tabs } from "antd";

import "./PageTabs.scss";

interface PageTab {
  /** Số bản ghi của tab; chưa biết thì bỏ trống. */
  count?: number;
  key: string;
  label: string;
}

interface PageTabsProps {
  activeKey: string;
  items: readonly PageTab[];
  /** Tên của hàng tab cho trình đọc màn hình. */
  label: string;
  onChange: (key: string) => void;
}

export const PageTabs = ({ activeKey, items, label, onChange }: PageTabsProps) => (
  <Tabs
    activeKey={activeKey}
    aria-label={label}
    className="page-tabs"
    items={items.map(({ count, key, label: name }) => ({
      key,
      label: count === undefined ? name : <>{name} <span className="page-tabs__count">{count}</span></>,
    }))}
    onChange={onChange}
  />
);

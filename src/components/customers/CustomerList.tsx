import { Empty, Grid, Input, List, Pagination, Select, Skeleton, theme } from "antd";
import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { useDebouncedSearch } from "@/hooks/useDebouncedSearch";
import {
  CustomerItem,
  type CustomerListRecord,
} from "@/components/customers/CustomerListItem";
import "./CustomerList.scss";

export interface CustomerListPagination {
  current: number;
  pageSize: number;
  total: number;
  onChange: (page: number, pageSize: number) => void;
}

export interface CustomerListProps {
  customers: CustomerListRecord[];
  loading: boolean;
  onView: (customer: CustomerListRecord) => void;
  onEdit: (customer: CustomerListRecord) => void;
  onDelete: (customer: CustomerListRecord) => void;
  pagination: CustomerListPagination;
  searchValue?: string;
  statusValue?: string;
  onSearch?: (value: string) => void;
  onStatusChange?: (value: string | undefined) => void;
  createButton?: ReactNode;
  canEdit?: boolean;
  canDelete?: boolean;
  error?: ReactNode;
}

const LoadingItems = () => (
  <div aria-label="Đang tải khách hàng" className="customer-list-loading" role="status">
    {Array.from({ length: 5 }, (_, index) => (
      <div className="customer-list-skeleton" key={index}>
        <Skeleton active avatar paragraph={{ rows: 3 }} title />
      </div>
    ))}
  </div>
);

export const CustomerList = ({
  customers,
  loading,
  onView,
  onEdit,
  onDelete,
  pagination,
  searchValue = "",
  statusValue,
  onSearch,
  onStatusChange,
  createButton,
  canEdit = true,
  canDelete = true,
  error,
}: CustomerListProps) => {
  const screens = Grid.useBreakpoint();
  const mobile = screens.md === false;
  const [searchDraft, setSearchDraft] = useState(searchValue);
  const [lastSearchValue, setLastSearchValue] = useState(searchValue);
  const { token } = theme.useToken();
  const debouncedSearch = useDebouncedSearch(searchDraft, 300);

  if (searchValue !== lastSearchValue) {
    setLastSearchValue(searchValue);
    setSearchDraft(searchValue);
  }

  useEffect(() => {
    if (!onSearch || debouncedSearch.trim() === searchValue.trim()) return;
    onSearch(debouncedSearch.trim());
  }, [debouncedSearch, onSearch, searchValue]);

  const statuses = useMemo(() => {
    const values = new Set(["active", "inactive"]);
    customers.forEach((customer) => {
      if (customer.status?.trim()) values.add(customer.status.trim());
    });
    return [...values].sort((left, right) => left.localeCompare(right));
  }, [customers]);

  const rootStyle: CSSProperties & { "--customer-divider": string; "--customer-focus": string } = {
    "--customer-divider": token.colorSplit,
    "--customer-focus": token.colorPrimary,
  };

  return (
    <section className="customer-list" style={rootStyle}>
      <div className="customer-list-header">
        <Input
          allowClear
          aria-label="Tìm khách hàng"
          className="customer-search"
          onChange={(event) => setSearchDraft(event.target.value)}
          placeholder="Tìm theo tên, email, số điện thoại hoặc MST"
          value={searchDraft}
        />
        <Select
          aria-label="Lọc theo trạng thái"
          className="customer-status-filter"
          onChange={(value) => onStatusChange?.(value || undefined)}
          options={[
            { label: "Tất cả trạng thái", value: "" },
            ...statuses.map((status) => ({ label: status, value: status })),
          ]}
          value={statusValue ?? ""}
        />
        {createButton}
      </div>

      {error}
      {loading ? (
        <LoadingItems />
      ) : customers.length === 0 ? (
        <Empty className="customer-list-empty" description="Không có khách hàng phù hợp" />
      ) : (
        <List<CustomerListRecord>
          className="customer-list-results"
          dataSource={customers}
          itemLayout="horizontal"
          locale={{ emptyText: <Empty description="Không có khách hàng" /> }}
          renderItem={(customer) => (
            <CustomerItem
              canDelete={canDelete}
              canEdit={canEdit}
              customer={customer}
              key={customer.id}
              mobile={mobile}
              onDelete={onDelete}
              onEdit={onEdit}
              onView={onView}
            />
          )}
          rowKey="id"
        />
      )}

      {!loading && pagination.total > 0 && (
        <Pagination
          className="customer-list-pagination"
          current={pagination.current}
          onChange={pagination.onChange}
          pageSize={pagination.pageSize}
          pageSizeOptions={[10, 20, 50, 100]}
          showSizeChanger
          showTotal={(total, range) => `${range[0]}–${range[1]} / ${total}`}
          size={mobile ? "small" : "default"}
          total={pagination.total}
        />
      )}
    </section>
  );
};

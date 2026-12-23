import {
  DeleteOutlined,
  EllipsisOutlined,
  EnvironmentOutlined,
  IdcardOutlined,
  MailOutlined,
  PhoneOutlined,
  UserOutlined,
} from "@ant-design/icons";
import {
  Avatar,
  Button,
  Dropdown,
  List,
  Popconfirm,
  Space,
  Tooltip,
  Typography,
  theme,
  type MenuProps,
} from "antd";
import { memo, type CSSProperties, type MouseEvent } from "react";

import type { Customer } from "@/types/customers/customer.types";
import { StatusTag } from "@/components/ui/StatusTag";
import type { StatusTone } from "@/types/status.types";
import { statusTone } from "@/utils/statusTone";

const EMPTY_VALUE = "—";

export interface CustomerListRecord extends Customer {
  createdAt?: string | null;
}

const getInitials = (name: string): string => {
  const words = name.trim().split(/\s+/u).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length > 1) return `${Array.from(words[0])[0]}${Array.from(words.at(-1) ?? "")[0]}`.toUpperCase();
  return Array.from(words[0]).slice(0, 2).join("").toUpperCase();
};

const hashName = (name: string): number => {
  let hash = 0;
  for (const character of name.trim().toLocaleLowerCase()) {
    hash = (hash * 31 + character.codePointAt(0)!) >>> 0;
  }
  return hash;
};

export const CustomerAvatar = ({ name }: { name: string }) => {
  const { token } = theme.useToken();
  const palette = [token.colorPrimary, token.colorSuccess, token.colorWarning, token.colorError, token.colorInfo];
  const background = palette[hashName(name) % palette.length];

  return (
    <Avatar
      aria-label={name || "Khách hàng"}
      className="customer-list-avatar"
      icon={!name.trim() ? <UserOutlined /> : undefined}
      size={48}
      style={{ backgroundColor: background, color: token.colorTextLightSolid, flex: "0 0 auto" }}
    >
      {name.trim() ? getInitials(name) : null}
    </Avatar>
  );
};

const getCustomerStatusTone = (status: string): StatusTone => {
  const normalized = status.trim().toLowerCase();
  if (normalized === "đang hoạt động") return "success";
  if (normalized === "không hoạt động") return "neutral";
  if (normalized === "chờ duyệt") return "warning";
  return statusTone(status);
};

export const CustomerStatusTag = ({ status }: { status?: string | null }) => {
  const value = status?.trim();
  if (!value) return <StatusTag label={EMPTY_VALUE} tone="neutral" />;
  return <StatusTag label={value} tone={getCustomerStatusTone(value)} />;
};

const formatAddress = (customer: Pick<
  Customer,
  "addressLine1" | "addressLine2" | "addressCity" | "addressState" | "addressZipCode" | "addressCountry"
>): string =>
  [
    customer.addressLine1,
    customer.addressLine2,
    customer.addressCity,
    customer.addressState,
    customer.addressZipCode,
    customer.addressCountry,
  ]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(", ");

const formatCreatedAt = (value?: string | null): string => {
  if (!value) return EMPTY_VALUE;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return EMPTY_VALUE;
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
};

const stopRowClick = (event: MouseEvent): void => event.stopPropagation();

interface CustomerItemProps {
  customer: CustomerListRecord;
  onView: (customer: CustomerListRecord) => void;
  onEdit: (customer: CustomerListRecord) => void;
  onDelete: (customer: CustomerListRecord) => void;
  canEdit: boolean;
  canDelete: boolean;
  mobile: boolean;
}

const CustomerItemComponent = ({ customer, onView, onEdit, onDelete, canEdit, canDelete, mobile }: CustomerItemProps) => {
  const { token } = theme.useToken();
  const fullAddress = formatAddress(customer) || EMPTY_VALUE;
  const email = customer.email?.trim();
  const phone = customer.phone?.trim();
  const taxId = customer.taxId?.trim();
  const rowStyle: CSSProperties & { "--customer-row-hover": string } = {
    borderColor: token.colorBorder,
    "--customer-row-hover": token.colorFillTertiary,
  };

  const deleteLabel = (
    <Popconfirm
      cancelText="Hủy"
      okButtonProps={{ danger: true }}
      okText="Xóa"
      onConfirm={() => onDelete(customer)}
      title={<>Xóa khách hàng <strong>{customer.name || EMPTY_VALUE}</strong>?</>}
    >
      <span onClick={stopRowClick}>Xóa khách hàng</span>
    </Popconfirm>
  );

  const mobileMenu: MenuProps["items"] = [
    { key: "view", icon: <UserOutlined />, label: "Xem" },
    ...(canEdit ? [{ key: "edit", label: "Sửa" }] : []),
    ...(canDelete ? [{ key: "delete", danger: true, icon: <DeleteOutlined />, label: deleteLabel }] : []),
  ];

  const actionButtons = mobile ? (
    <Dropdown
      menu={{
        items: mobileMenu,
        onClick: ({ key, domEvent }) => {
          domEvent.stopPropagation();
          if (key === "view") onView(customer);
          if (key === "edit") onEdit(customer);
        },
      }}
      placement="bottomRight"
      trigger={["click"]}
    >
      <Button
        aria-label={`Thao tác với ${customer.name || "khách hàng"}`}
        icon={<EllipsisOutlined />}
        onClick={stopRowClick}
      />
    </Dropdown>
  ) : (
    <Space size={8} wrap onClick={stopRowClick}>
      <Button size="small" onClick={() => onView(customer)}>Xem</Button>
      {canEdit && <Button size="small" onClick={() => onEdit(customer)}>Sửa</Button>}
      {canDelete && (
        <Popconfirm
          cancelText="Hủy"
          okButtonProps={{ danger: true }}
          okText="Xóa"
          onConfirm={() => onDelete(customer)}
          title={<>Xóa khách hàng <strong>{customer.name || EMPTY_VALUE}</strong>?</>}
        >
          <Button danger size="small" onClick={stopRowClick}>Xóa</Button>
        </Popconfirm>
      )}
    </Space>
  );

  return (
    <List.Item
      actions={[
        <div className="customer-list-actions" key="actions" onClick={stopRowClick}>
          <Typography.Text className="customer-created-date" type="secondary">
            Ngày tạo: {formatCreatedAt(customer.createdAt)}
          </Typography.Text>
          {actionButtons}
        </div>,
      ]}
      className="customer-list-item"
      onClick={() => onView(customer)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onView(customer);
        }
      }}
      style={rowStyle}
      tabIndex={0}
    >
      <List.Item.Meta
        avatar={<CustomerAvatar name={customer.name || ""} />}
        description={
          <div className="customer-list-description">
            <Space className="customer-contact-row" size={[16, 4]} wrap>
              {email ? (
                <Typography.Link copyable={{ text: email }} href={`mailto:${email}`} onClick={stopRowClick}>
                  <MailOutlined /> <span>{email}</span>
                </Typography.Link>
              ) : (
                <Typography.Text type="secondary"><MailOutlined /> {EMPTY_VALUE}</Typography.Text>
              )}
              {phone ? (
                <Typography.Link copyable={{ text: phone }} href={`tel:${phone}`} onClick={stopRowClick}>
                  <PhoneOutlined /> <span>{phone}</span>
                </Typography.Link>
              ) : (
                <Typography.Text type="secondary"><PhoneOutlined /> {EMPTY_VALUE}</Typography.Text>
              )}
            </Space>
            <Typography.Text className="customer-tax-row" type={taxId ? undefined : "secondary"}>
              <IdcardOutlined /> <span>MST: {taxId || EMPTY_VALUE}</span>
            </Typography.Text>
            <Tooltip placement="topLeft" title={fullAddress === EMPTY_VALUE ? undefined : fullAddress}>
                <Typography.Text className="customer-address-row" ellipsis type={!formatAddress(customer) ? "secondary" : undefined}>
                <EnvironmentOutlined /> <span>{fullAddress}</span>
              </Typography.Text>
            </Tooltip>
            {customer.notes?.trim() ? (
              <Typography.Text className="customer-notes-row" ellipsis type="secondary">
                {customer.notes.trim()}
              </Typography.Text>
            ) : null}
          </div>
        }
        title={
          <Space className="customer-title-row" size={[8, 4]} wrap>
            <Tooltip title={customer.name || EMPTY_VALUE}>
              <Typography.Text className="customer-name" ellipsis strong>
                {customer.name?.trim() || EMPTY_VALUE}
              </Typography.Text>
            </Tooltip>
            <CustomerStatusTag status={customer.status} />
            {customer.isVatExempt && <StatusTag label="Miễn VAT" tone="processing" />}
          </Space>
        }
      />
    </List.Item>
  );
};

CustomerItemComponent.displayName = "CustomerItem";
export const CustomerItem = memo(CustomerItemComponent);

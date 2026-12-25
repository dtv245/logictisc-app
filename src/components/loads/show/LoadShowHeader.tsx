/**
 * Đầu trang Load Show: breadcrumb, mã/tên Load, khách hàng, trạng thái, rủi ro, hàng nguy hiểm
 * và các thao tác thật (mỗi nút đi qua useCan; sửa bị ẩn khi backend coi Load là bất biến).
 */
import {
  ArrowLeftOutlined,
  AuditOutlined,
  CopyOutlined,
  DeploymentUnitOutlined,
  EditOutlined,
  MoreOutlined,
  PrinterOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { useCan } from "@refinedev/core";
import { App, Breadcrumb, Button, Col, Dropdown, Row, Space, Tag, Tooltip, Typography } from "antd";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { StatusTag } from "@/components/ui/StatusTag";
import { loadShippingConfirmationPath, routes } from "@/constants/routes";
import type { Load } from "@/types/loads/load.types";
import type { TmsRiskLevel } from "@/types/tms-flow/tmsFlow.types";
import { statusTone } from "@/utils/statusTone";

/** Backend từ chối sửa Load ở các trạng thái này (LOAD_IMMUTABLE_STATUS). */
const IMMUTABLE_STATUSES = new Set(["DELIVERED", "CANCELLED", "COMPLETED"]);

export interface LoadShowHeaderProps {
  load: Load;
  risk: TmsRiskLevel;
  /** Chuyển sang một tab trên cùng trang (ví dụ "financial" khi lập hóa đơn). */
  onOpenTab: (key: string) => void;
  canOpenFinancial: boolean;
}

export function LoadShowHeader({ load, risk, onOpenTab, canOpenFinancial }: LoadShowHeaderProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const id = String(load.id);
  const status = (load.status ?? "").toUpperCase();
  const immutable = IMMUTABLE_STATUSES.has(status) || Boolean(load.cancelledAt);

  const editAccess = useCan({ resource: "loads", action: "edit", params: { id } });
  const canEdit = editAccess.data?.can === true && getResourceCapabilities("loads").edit;
  const canDispatch = useCan({ resource: "loads", action: "dispatch", params: { id } }).data?.can === true;
  const canInvoice = useCan({ resource: "invoices", action: "BILLING_GENERATE" }).data?.can === true;

  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate(routes.resources.loads.list);
  };

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(String(load.number));
      void message.success(t("loadShow.actions.copied"));
    } catch {
      /* Trình duyệt chặn clipboard: không báo thành công giả. */
    }
  };

  return (
    <Row gutter={[16, 12]} align="middle" justify="space-between" data-testid="shipment-header" style={{ marginBottom: 16 }}>
      <Col flex="auto">
        <Space direction="vertical" size={4} style={{ width: "100%" }}>
          <Breadcrumb
            items={[
              { title: <Link to={routes.resources.loads.list}>{t("loadShow.breadcrumb.loads")}</Link> },
              { title: `#${load.number}` },
            ]}
          />
          <Space align="center" wrap size={8}>
            <Tooltip title={t("loadShow.actions.back")}>
              <Button type="text" icon={<ArrowLeftOutlined />} aria-label={t("loadShow.actions.back")} onClick={goBack} />
            </Tooltip>
            <Typography.Title level={3} style={{ margin: 0 }} data-testid="load-show-title">
              #{load.number} · {load.name}
            </Typography.Title>
            <StatusTag label={t(`loadShow.loadStatus.${load.status.toUpperCase()}`, { defaultValue: load.status })} tone={statusTone(load.status, "loads")} />
            {risk !== "none" && !immutable && (
              <Tag color={risk === "delayed" ? "error" : "warning"} icon={<WarningOutlined />} data-testid="load-risk-tag">
                {t(`loadShow.risk.${risk}`)}
              </Tag>
            )}
            {load.isHazmat && (
              <Tag color="volcano" icon={<WarningOutlined />} data-testid="load-hazmat-tag">
                {t("loadShow.hazmat")}
                {load.hazmatClass ? ` · ${load.hazmatClass}` : ""}
              </Tag>
            )}
          </Space>
          <Typography.Text type="secondary">{load.customerName || load.customerId}</Typography.Text>
        </Space>
      </Col>
      <Col>
        <Space wrap>
          {canEdit && !immutable && (
            <Button icon={<EditOutlined />} onClick={() => navigate(routes.resources.loads.edit.replace(":id", encodeURIComponent(id)))}>
              {t("loadShow.actions.edit")}
            </Button>
          )}
          {canDispatch && !immutable && (
            <Button
              icon={<DeploymentUnitOutlined />}
              onClick={() => navigate(`${routes.tmsFlow.dispatch}?shipment=${encodeURIComponent(id)}`)}
              data-testid="load-dispatch-action"
            >
              {t("loadShow.actions.dispatch")}
            </Button>
          )}
          <Button icon={<PrinterOutlined />} onClick={() => navigate(loadShippingConfirmationPath(id))}>
            {t("loadShow.actions.print")}
          </Button>
          {canInvoice && canOpenFinancial && (
            <Button type="primary" icon={<AuditOutlined />} onClick={() => onOpenTab("financial")} data-testid="load-invoice-action">
              {t("loadShow.actions.invoice")}
            </Button>
          )}
          <Dropdown
            trigger={["click"]}
            menu={{
              items: [
                { key: "copy", icon: <CopyOutlined />, label: t("loadShow.actions.copyNumber"), onClick: () => void copyNumber() },
              ],
            }}
          >
            <Button icon={<MoreOutlined />} aria-label={t("loadShow.actions.more")} />
          </Dropdown>
        </Space>
      </Col>
    </Row>
  );
}

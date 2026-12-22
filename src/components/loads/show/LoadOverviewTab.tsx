/**
 * Tab Tổng quan: khách hàng, điểm lấy/giao, hàng hóa, ghi chú — Card + Descriptions,
 * chỉ các trường backend có. Không có LoadItems nên không có bảng dòng hàng.
 */
import { EnvironmentOutlined, FlagOutlined, InboxOutlined, ProfileOutlined, UserOutlined } from "@ant-design/icons";
import { useCan } from "@refinedev/core";
import { Button, Card, Col, Descriptions, Row as GridRow, Space, Tag, Typography } from "antd";
import type { DescriptionsProps } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { LoadCustomerCard } from "@/components/loads/LoadCustomerCard";
import { routes } from "@/constants/routes";
import type { Load } from "@/types/loads/load.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { cubicFeetToCubicMeters, lbsToKg } from "@/utils/loads/loadUnits";
import { formatNumberVN } from "@/utils/vehicle";
import { LoadItemsCard } from "@/components/loads/show/LoadItemsCard";

type Item = NonNullable<DescriptionsProps["items"]>[number];
type Row = { key: string; label: ReactNode; value: ReactNode };
/** Bỏ các dòng không có dữ liệu thay vì in "—" hàng loạt. */
const present = (rows: Row[]): Item[] =>
  rows
    .filter(({ value }) => value !== null && value !== undefined && value !== "")
    .map(({ key, label, value }) => ({ key, label, children: value }));

const coordinates = (lat?: number | null, lng?: number | null) =>
  lat != null && lng != null ? `${lat.toFixed(6)}, ${lng.toFixed(6)}` : null;

const street = (line1?: string | null, line2?: string | null) =>
  [line1, line2].filter((part) => part && part.trim()).join(", ") || null;

export function LoadOverviewTab({ load }: { load: Load }) {
  const { t } = useTranslation();
  const canViewCustomer = useCan({ resource: "customers", action: "show", params: { id: load.customerId } }).data?.can === true;

  const stop = (kind: "origin" | "destination") => {
    const pickup = kind === "origin";
    return present([
      { key: "address", label: t("loadShow.overview.address"),
        value: street(pickup ? load.originAddressLine1 : load.destinationAddressLine1, pickup ? load.originAddressLine2 : load.destinationAddressLine2) },
      { key: "city", label: t("loadShow.overview.city"), value: pickup ? load.originAddressCity : load.destinationAddressCity },
      { key: "state", label: t("loadShow.overview.state"), value: pickup ? load.originAddressState : load.destinationAddressState },
      { key: "country", label: t("loadShow.overview.country"), value: pickup ? load.originAddressCountry : load.destinationAddressCountry },
      { key: "coordinates", label: t("loadShow.overview.coordinates"),
        value: pickup ? coordinates(load.originLocationLatitude, load.originLocationLongitude)
          : coordinates(load.destinationLocationLatitude, load.destinationLocationLongitude) },
      { key: "time", label: t(pickup ? "loadShow.overview.requestedPickup" : "loadShow.overview.requestedDelivery"),
        value: (pickup ? load.requestedPickupDate : load.requestedDeliveryDate)
          ? formatDateTime(pickup ? load.requestedPickupDate : load.requestedDeliveryDate) : null },
    ]);
  };

  const cargo = present([
    { key: "name", label: t("loadShow.overview.loadName"), value: load.name },
    { key: "type", label: t("loadShow.overview.loadType"), value: load.type ? <Tag>{load.type}</Tag> : null },
    { key: "weight", label: t("loadShow.overview.weight"), value: load.weightLbs != null ? `${formatNumberVN(Math.round(lbsToKg(load.weightLbs)))} kg` : null },
    { key: "volume", label: t("loadShow.overview.volume"), value: load.volumeCuft != null ? `${cubicFeetToCubicMeters(load.volumeCuft)} m³` : null },
    { key: "hazmat", label: t("loadShow.overview.hazmat"),
      value: load.isHazmat ? <Tag color="volcano">{t("loadShow.overview.yes")}</Tag> : t("loadShow.overview.no") },
    { key: "hazmatClass", label: t("loadShow.overview.hazmatClass"), value: load.isHazmat ? load.hazmatClass : null },
    { key: "unNumber", label: t("loadShow.overview.unNumber"), value: load.isHazmat ? load.unNumber : null },
  ]);

  const extra = present([
    { key: "notes", label: t("loadShow.overview.noteText"),
      value: load.notes ? <Typography.Paragraph style={{ marginBottom: 0, whiteSpace: "pre-wrap" }}>{load.notes}</Typography.Paragraph>
        : <Typography.Text type="secondary">{t("loadShow.overview.noNotes")}</Typography.Text> },
    { key: "dispatcher", label: t("loadShow.overview.dispatcher"), value: load.assignedDispatcherName },
    { key: "source", label: t("loadShow.overview.source"), value: load.source },
  ]);

  return (
    <GridRow gutter={[16, 16]} data-testid="load-overview-panel">
      <Col xs={24} xl={10}>
        <Card
          title={<Space><UserOutlined />{t("loadShow.overview.customer")}</Space>}
          extra={canViewCustomer ? (
            <Link to={routes.resources.customers.show.replace(":id", encodeURIComponent(load.customerId))}>
              <Button type="link" size="small">{t("loadShow.overview.viewCustomer")}</Button>
            </Link>
          ) : null}
          style={{ height: "100%" }}
        >
          <Typography.Title level={5} style={{ marginTop: 0 }}>{load.customerName || load.customerId}</Typography.Title>
          <LoadCustomerCard customerId={load.customerId} />
        </Card>
      </Col>
      <Col xs={24} xl={14}>
        <Card title={<Space><InboxOutlined />{t("loadShow.overview.cargo")}</Space>} style={{ height: "100%" }}>
          <Descriptions size="small" column={{ xs: 1, sm: 2 }} items={cargo} />
        </Card>
      </Col>
      <Col span={24}>
        <LoadItemsCard load={load} />
      </Col>
      <Col span={24}>
        <Card title={t("loadShow.overview.route")}>
          <GridRow gutter={[24, 16]}>
            <Col xs={24} lg={12} data-testid="load-overview-pickup">
              <Typography.Title level={5}><EnvironmentOutlined style={{ color: "#1677ff" }} /> {t("loadShow.overview.pickup")}</Typography.Title>
              <Descriptions size="small" column={1} bordered items={stop("origin")} />
            </Col>
            <Col xs={24} lg={12} data-testid="load-overview-delivery">
              <Typography.Title level={5}><FlagOutlined style={{ color: "#52c41a" }} /> {t("loadShow.overview.delivery")}</Typography.Title>
              <Descriptions size="small" column={1} bordered items={stop("destination")} />
            </Col>
          </GridRow>
        </Card>
      </Col>
      <Col span={24}>
        <Card title={<Space><ProfileOutlined />{t("loadShow.overview.notes")}</Space>}>
          <Descriptions size="small" column={1} items={extra} />
        </Card>
      </Col>
    </GridRow>
  );
}

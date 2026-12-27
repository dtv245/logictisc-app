/** Tab Giấy tờ: một bảng cho mọi loại giấy, nhắc giấy sắp hết hạn, chi tiết bằng lái và bảo hiểm. */
import { DownOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Col, Descriptions, Dropdown, Flex, Row, Table, type TableColumnsType } from "antd";
import { useTranslation } from "react-i18next";

import { RecordArea } from "@/components/drivers/profile/RecordArea";
import { RecordMenu } from "@/components/drivers/profile/RecordMenu";
import { StatusTag } from "@/components/ui/StatusTag";
import { useDriverFormat } from "@/hooks/drivers/useDriverFormat";
import { DRIVING_PAPERS, HR_PAPERS, useDriverPapers } from "@/hooks/drivers/useDriverPapers";
import { useDriverRecordText } from "@/hooks/drivers/useDriverRecordText";
import type { OpenRecordAction } from "@/types/drivers/driverRecordAction.types";
import { papersToRenew, type DriverPaperRow, type PaperSection } from "@/utils/drivers/driverPaperRows";
import { paperDue } from "@/utils/drivers/driverPapers";
import { maskedNumber } from "@/utils/drivers/driverRecordValues";
import { displayValue } from "@/utils/formatters/display";

const ALL_PAPERS = [...DRIVING_PAPERS, ...HR_PAPERS];

interface DriverPapersTabProps {
  driverId: string;
  onAction: OpenRecordAction;
  /** Các loại giấy hiện trong bảng; bỏ trống là tất cả loại được xem. */
  sections?: readonly PaperSection[];
}

const useRowText = () => {
  const { t } = useTranslation();
  const { choice } = useDriverRecordText();
  const { due } = useDriverFormat();
  return {
    name: ({ section, variant }: DriverPaperRow): string => {
      switch (section) {
        case "licenses":
          return t("drivers.paper.licenseClass", { value: variant });
        case "certifications":
          return variant ?? "";
        case "contracts":
          return t("driverProfile.papers.contract", { type: choice(variant).toLocaleLowerCase() });
        default:
          return t(`drivers.paper.${section === "insurances" ? "HEALTH_INSURANCE" : "HEALTH_CHECK"}`);
      }
    },
    status: ({ active, expiryDate, expiryStatus }: DriverPaperRow) => {
      if (!active) return { label: t("driverProfile.papers.retired"), tone: "neutral" as const };
      if (!expiryDate || !expiryStatus) return { label: t("driverProfile.papers.inForce"), tone: "success" as const };
      const state = paperDue({ expiryDate, expiryStatus }, new Date());
      return { label: due(state), tone: state.tone };
    },
  };
};

const RenewAlert = ({ onAction, rows }: { onAction?: OpenRecordAction; rows: readonly DriverPaperRow[] }) => {
  const { t } = useTranslation();
  const { name, status } = useRowText();
  if (rows.length === 0) return null;
  const isExpired = rows.some(({ expiryStatus }) => expiryStatus === "EXPIRED");
  const list = rows.map((row) => t("driverProfile.papers.item", { name: name(row), state: status(row).label.toLocaleLowerCase() }));
  const isRequired = rows.some(({ section }) => section === "licenses" || section === "health-checks");
  return (
    <Alert
      action={
        onAction ? (
          <Button onClick={() => onAction({ kind: "create", section: rows[0].section })} type="primary">
            {t("driverProfile.papers.renew")}
          </Button>
        ) : null
      }
      className="action-alert"
      description={[list.join(". "), ...(isRequired ? [t("driverProfile.papers.required")] : [])].join(". ")}
      message={t(`driverProfile.papers.${isExpired ? "expired" : "expiring"}`, { count: rows.length })}
      showIcon
      type={isExpired ? "error" : "warning"}
    />
  );
};

export const DriverPapersTab = ({ driverId, onAction, sections = ALL_PAPERS }: DriverPapersTabProps) => {
  const { t } = useTranslation();
  const { choice, date, fieldName, money } = useDriverRecordText();
  const { name, status } = useRowText();
  const { editable, insurance, license, queries, rows } = useDriverPapers(driverId, sections);
  const toRenew = papersToRenew(rows);
  const title = (key: string) => t(`driverProfile.papers.columns.${key}`);

  const columns: TableColumnsType<DriverPaperRow> = [
    { key: "name", title: title("name"), render: (_, row) => name(row) },
    { key: "number", title: title("number"), render: (_, row) => row.number ?? "—" },
    { key: "issued", title: title("issued"), render: (_, row) => date(row.issuedDate) },
    {
      key: "expiry",
      title: title("expiry"),
      render: (_, row) => (row.expiryDate ? date(row.expiryDate) : t("driverProfile.papers.noExpiry")),
    },
    { key: "place", title: title("place"), render: (_, row) => displayValue(row.place) },
    { key: "status", title: title("status"), render: (_, row) => <StatusTag {...status(row)} /> },
    {
      key: "actions",
      width: 56,
      render: (_, row) => <RecordMenu name={name(row)} onAction={onAction} record={row.record} section={row.section} />,
    },
  ];
  const licenseItems = license
    ? [
        { key: "licenseClass", children: license.licenseClass },
        { key: "licenseNumber", children: maskedNumber(license.licenseNumber) },
        { key: "remainingPoints", children: license.remainingPoints == null ? "—" : t("driverProfile.papers.points", { count: license.remainingPoints }) },
        { key: "medicalCertificateExpiryDate", children: date(license.medicalCertificateExpiryDate) },
        { key: "endorsements", children: displayValue(license.endorsements) },
      ]
    : [];
  const insuranceItems = insurance
    ? [
        { key: "socialInsuranceNumber", children: maskedNumber(insurance.socialInsuranceNumber) },
        { key: "participationStartDate", children: date(insurance.participationStartDate) },
        { key: "socialInsuranceStatus", children: insurance.socialInsuranceStatus ? choice(insurance.socialInsuranceStatus) : "—" },
        { key: "healthInsuranceStatus", children: insurance.healthInsuranceStatus ? choice(insurance.healthInsuranceStatus) : "—" },
        {
          key: "unemploymentInsuranceStatus",
          children: insurance.unemploymentInsuranceStatus ? choice(insurance.unemploymentInsuranceStatus) : "—",
        },
        { key: "insuredSalary", children: money(insurance.insuredSalary) },
      ]
    : [];
  const details = [
    { items: licenseItems, key: "licenses" },
    { items: insuranceItems, key: "insurances" },
  ].filter(({ items }) => items.length > 0);

  return (
    <Flex gap={16} vertical>
      <RenewAlert onAction={toRenew[0] && editable.includes(toRenew[0].section) ? onAction : undefined} rows={toRenew} />
      <Card
        className="table-card"
        extra={
          editable.length > 0 ? (
            <Dropdown
              menu={{
                items: editable.map((section) => ({
                  key: section,
                  label: t(`driverProfile.sections.${section}`),
                  onClick: () => onAction({ kind: "create", section }),
                })),
              }}
              trigger={["click"]}
            >
              <Button icon={<PlusOutlined />}>
                {t("driverProfile.papers.add")}
                <DownOutlined />
              </Button>
            </Dropdown>
          ) : null
        }
        title={t("driverProfile.papers.title")}
      >
        <RecordArea inTable queries={queries}>
          <Table<DriverPaperRow>
            columns={columns}
            dataSource={rows}
            locale={{ emptyText: t("driverProfile.papers.empty") }}
            pagination={false}
            scroll={{ x: "max-content" }}
            size="middle"
          />
        </RecordArea>
      </Card>
      {details.length > 0 ? (
        <Row gutter={[16, 16]}>
          {details.map(({ items, key }) => (
            <Col key={key} lg={details.length > 1 ? 12 : 24} xs={24}>
              <Card style={{ height: "100%" }} title={t(`driverProfile.sections.${key}`)}>
                <Descriptions
                  className="resource-detail-view"
                  column={1}
                  items={items.map((item) => ({ ...item, label: fieldName(item.key) }))}
                  size="small"
                />
              </Card>
            </Col>
          ))}
        </Row>
      ) : null}
    </Flex>
  );
};

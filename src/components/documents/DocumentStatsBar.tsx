import React from "react";
import { Card, Col, Progress, Row, Skeleton, Space, Typography } from "antd";
import {
  CloudServerOutlined,
  FileDoneOutlined,
  FolderOpenOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import { formatFileSize } from "@/utils/documents/fileSize";

const { Text, Title } = Typography;

// Giả lập hạn mức lưu trữ 100MB cho cloud container
const STORAGE_LIMIT_BYTES = 100 * 1024 * 1024;

export interface DocumentStatsBarProps {
  totalDocuments: number;
  totalSizeBytes: number;
  transportCount: number;
  fleetCount: number;
  activeCount: number;
  loading?: boolean;
  /** Clarifies which figures are page-local when the server has no aggregate. */
  scopeNote?: string;
}

interface DocumentStatCardProps {
  label: string;
  icon: React.ReactNode;
  iconBackground: string;
  iconColor: string;
  value: React.ReactNode;
  footer: React.ReactNode;
  loading: boolean;
}

/** DUP-06: one KPI card of the document library header. */
const DocumentStatCard: React.FC<DocumentStatCardProps> = ({
  label,
  icon,
  iconBackground,
  iconColor,
  value,
  footer,
  loading,
}) => (
  <Col xs={24} sm={12} lg={6}>
    <Card
      variant="borderless"
      style={{
        borderRadius: 12,
        background: "#ffffff",
        boxShadow: "0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.03)",
        height: "100%",
      }}
      styles={{ body: { padding: 18 } }}
    >
      {loading ? (
        <Skeleton active paragraph={{ rows: 1 }} />
      ) : (
        <Space direction="vertical" size={4} style={{ width: "100%" }}>
          <Space style={{ justifyContent: "space-between", width: "100%" }}>
            <Text type="secondary" style={{ fontSize: 13, fontWeight: 500 }}>
              {label}
            </Text>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: iconBackground,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: iconColor,
              }}
            >
              {icon}
            </div>
          </Space>
          <Title level={3} style={{ margin: 0, fontWeight: 700 }}>
            {value}
          </Title>
          {footer}
        </Space>
      )}
    </Card>
  </Col>
);

export const DocumentStatsBar: React.FC<DocumentStatsBarProps> = ({
  totalDocuments,
  totalSizeBytes,
  transportCount,
  fleetCount,
  activeCount,
  loading = false,
  scopeNote,
}) => {
  const { t } = useTranslation();

  const storagePercent = Math.min(
    100,
    Math.round((totalSizeBytes / STORAGE_LIMIT_BYTES) * 100),
  );

  return (
    <>
      {scopeNote ? (
        <Text type="secondary" style={{ display: "block", fontSize: 12, marginBottom: 8 }}>
          {scopeNote}
        </Text>
      ) : null}
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <DocumentStatCard
          label={t("documents.dropbox.totalFiles")}
          icon={<FolderOpenOutlined style={{ fontSize: 16 }} />}
          iconBackground="#eff6ff"
          iconColor="#2563eb"
          value={totalDocuments}
          footer={
            <Text type="secondary" style={{ fontSize: 12 }}>
              {activeCount} {t("documents.status.active").toLowerCase()}
            </Text>
          }
          loading={loading}
        />
        <DocumentStatCard
          label={t("documents.dropbox.storageUsed")}
          icon={<CloudServerOutlined style={{ fontSize: 16 }} />}
          iconBackground="#f0fdf4"
          iconColor="#16a34a"
          value={formatFileSize(totalSizeBytes)}
          footer={
            <Progress
              percent={storagePercent}
              size="small"
              status="active"
              strokeColor="#16a34a"
              showInfo={false}
              style={{ margin: "2px 0 0" }}
            />
          }
          loading={loading}
        />
        <DocumentStatCard
          label={t("documents.dropbox.transportDocs")}
          icon={<FileDoneOutlined style={{ fontSize: 16 }} />}
          iconBackground="#fdf4ff"
          iconColor="#9333ea"
          value={transportCount}
          footer={
            <Text type="secondary" style={{ fontSize: 12 }}>
              BOL & POD
            </Text>
          }
          loading={loading}
        />
        <DocumentStatCard
          label={t("documents.dropbox.fleetDocs")}
          icon={<SafetyCertificateOutlined style={{ fontSize: 16 }} />}
          iconBackground="#fff7ed"
          iconColor="#ea580c"
          value={fleetCount}
          footer={
            <Text type="secondary" style={{ fontSize: 12 }}>
              License, Inspection & DVIR
            </Text>
          }
          loading={loading}
        />
      </Row>
    </>
  );
};

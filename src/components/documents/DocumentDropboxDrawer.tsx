import React, { useState } from "react";
import {
  Button,
  Descriptions,
  Drawer,
  Popconfirm,
  Space,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import {
  CloudDownloadOutlined,
  DeleteOutlined,
  EnvironmentOutlined,
  EyeOutlined,
  LinkOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import type { Document } from "@/types/documents/document.types";
import { StatusTag } from "@/components/ui/StatusTag";
import { statusTone } from "@/utils/statusTone";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { getFileVisual } from "@/components/documents/documentUtils";
import { documentTypeLabelKey } from "@/utils/documents/documentType";
import { formatFileSize } from "@/utils/documents/fileSize";
import { downloadDocumentFile } from "@/lib/documents/documentDownload";

const { Text, Title, Paragraph } = Typography;

export interface DocumentDropboxDrawerProps {
  open: boolean;
  document: Document | null;
  onClose: () => void;
  onDelete: (doc: Document) => Promise<boolean>;
  deletePending?: boolean;
  onViewDocument?: (doc: Document) => void;
  onDownload?: (doc: Document) => void;
}

export const DocumentDropboxDrawer: React.FC<DocumentDropboxDrawerProps> = ({
  open,
  document: doc,
  onClose,
  onDelete,
  deletePending = false,
  onViewDocument,
  onDownload,
}) => {
  const { t, i18n } = useTranslation();
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  if (!doc) return null;

  const visual = getFileVisual(doc.fileName, doc.contentType, doc.type);

  const handleDownload = () => {
    if (onDownload) {
      onDownload(doc);
    } else {
      void downloadDocumentFile(doc);
    }
  };

  return (
    <Drawer
      className="documents-dropbox-drawer"
      open={open}
      onClose={() => {
        if (!deletePending) {
          setDeleteConfirmOpen(false);
          onClose();
        }
      }}
      closable={!deletePending}
      maskClosable={!deletePending}
      keyboard={!deletePending}
      width="min(500px, 100vw)"
      title={t("documents.dropbox.fileDetailsTitle")}
      extra={
        <Space wrap>
          {onViewDocument && (
            <Button
              icon={<EyeOutlined />}
              onClick={() => onViewDocument(doc)}
              aria-label="Xem trực tiếp"
            >
              Xem trước
            </Button>
          )}
          <Tooltip title={t("documents.dropbox.download", { defaultValue: "Tải xuống tài liệu" })}>
            <Button
              icon={<CloudDownloadOutlined />}
              onClick={handleDownload}
              aria-label={t("documents.dropbox.download")}
            >
              {t("documents.dropbox.download")}
            </Button>
          </Tooltip>
          <Popconfirm
            title={t("documents.dropbox.deleteConfirm")}
            open={deleteConfirmOpen}
            onOpenChange={(nextOpen) => {
              if (!deletePending) setDeleteConfirmOpen(nextOpen);
            }}
            onConfirm={async () => {
              if (deletePending) return;
              const deleted = await onDelete(doc);
              if (deleted) {
                setDeleteConfirmOpen(false);
                onClose();
              }
            }}
            okText={t("actions.confirm")}
            cancelText={t("actions.cancel")}
            okButtonProps={{ loading: deletePending }}
          >
            <Button
              danger
              icon={<DeleteOutlined />}
              disabled={deletePending}
              aria-label={t("documents.dropbox.delete")}
            >
              {t("documents.dropbox.delete")}
            </Button>
          </Popconfirm>
        </Space>
      }
    >
      {/* File Card Banner */}
      <div
        style={{
          background: visual.bgColor,
          borderRadius: 14,
          padding: 20,
          textAlign: "center",
          marginBottom: 20,
        }}
      >
        <div style={{ marginBottom: 12 }}>{visual.icon}</div>
        <Title
          level={4}
          style={{
            margin: "0 0 6px",
            wordBreak: "break-all",
            color: "#0f172a",
          }}
        >
          {doc.fileName}
        </Title>
        <Space size={8} wrap style={{ justifyContent: "center" }}>
          <Tag color="blue" style={{ borderRadius: 4, fontWeight: 500 }}>
            {t(documentTypeLabelKey(doc.type), { defaultValue: doc.type })}
          </Tag>
          <StatusTag
            label={t(`documents.status.${doc.status}`, { defaultValue: doc.status })}
            tone={statusTone(doc.status)}
          />
          <Text type="secondary" style={{ fontSize: 13 }}>
            {formatFileSize(doc.fileSizeBytes)}
          </Text>
        </Space>
      </div>

      {/* Hành động xem trực tiếp nổi bật */}
      {onViewDocument && (
        <Button
          type="primary"
          icon={<EyeOutlined />}
          onClick={() => onViewDocument(doc)}
          style={{
            width: "100%",
            height: 42,
            borderRadius: 8,
            background: "#0284c7",
            borderColor: "#0284c7",
            marginBottom: 20,
            fontWeight: 600,
            fontSize: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
          data-testid="drawer-view-document-btn"
        >
          Xem tài liệu trực tiếp trên web
        </Button>
      )}

      {/* Khung xem trước thu nhỏ (Live Mini-Preview) */}
      <div
        style={{
          border: "1px solid #e2e8f0",
          borderRadius: 10,
          background: "#ffffff",
          padding: 16,
          marginBottom: 20,
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <Text strong style={{ fontSize: 13, color: "#1e293b", display: "flex", alignItems: "center", gap: 6 }}>
            <SafetyCertificateOutlined style={{ color: "#16a34a" }} /> Bản xem trước chứng từ
          </Text>
          <span style={{ fontSize: 11, color: "#16a34a", fontWeight: 600 }}>● ĐÃ XÁC THỰC</span>
        </div>
        <div
          style={{
            background: "#f8fafc",
            border: "1px dashed #cbd5e1",
            borderRadius: 6,
            padding: 12,
            fontSize: 12,
            lineHeight: 1.6,
          }}
        >
          <div><strong>Tiêu đề:</strong> {doc.fileName}</div>
          <div><strong>Loại:</strong> {(doc.type || "Chung").toUpperCase()}</div>
          {doc.recipientName && <div><strong>Người nhận ký:</strong> {doc.recipientName}</div>}
          {doc.capturedAt && <div><strong>Thời gian:</strong> {formatDateTime(doc.capturedAt, { locale: i18n.language })}</div>}
          {doc.captureLatitude && doc.captureLongitude && (
            <div><strong>Tọa độ:</strong> {doc.captureLatitude.toFixed(4)}, {doc.captureLongitude.toFixed(4)}</div>
          )}
          <div style={{ marginTop: 8, textAlign: "right" }}>
            <Button
              size="small"
              type="link"
              onClick={() => onViewDocument ? onViewDocument(doc) : undefined}
              style={{ padding: 0, fontWeight: 600 }}
            >
              Mở toàn màn hình →
            </Button>
          </div>
        </div>
      </div>

      {/* Thông tin kỹ thuật file */}
      <Title level={5} style={{ marginBottom: 12, fontSize: 14, fontWeight: 600 }}>
        {t("documents.dropbox.fileInfo")}
      </Title>
      <Descriptions size="small" column={1} bordered style={{ marginBottom: 20 }}>
        <Descriptions.Item label={t("columns.documents.fileName")}>
          <Text copyable>{doc.fileName}</Text>
        </Descriptions.Item>
        {doc.originalFileName && (
          <Descriptions.Item label="Tên file gốc">
            {doc.originalFileName}
          </Descriptions.Item>
        )}
        <Descriptions.Item label={t("documents.dropbox.fileSize")}>
          {formatFileSize(doc.fileSizeBytes)}{" "}
          {doc.fileSizeBytes ? `(${doc.fileSizeBytes.toLocaleString()} bytes)` : ""}
        </Descriptions.Item>
        <Descriptions.Item label={t("documents.dropbox.fileType")}>
          {doc.contentType || "—"}
        </Descriptions.Item>
        <Descriptions.Item label={t("documents.dropbox.ownerType")}>
          <Tag>{doc.ownerType}</Tag>
        </Descriptions.Item>
        {doc.blobContainer && (
          <Descriptions.Item label={t("documents.dropbox.blobContainer")}>
            {doc.blobContainer}
          </Descriptions.Item>
        )}
        {doc.blobPath && (
          <Descriptions.Item label={t("documents.dropbox.blobPath")}>
            <Text copyable ellipsis style={{ maxWidth: 240 }}>
              {doc.blobPath}
            </Text>
          </Descriptions.Item>
        )}
        <Descriptions.Item label={t("documents.dropbox.createdAt")}>
          {formatDateTime(doc.capturedAt ?? doc.createdAt, { locale: i18n.language })}
        </Descriptions.Item>
        {doc.uploadedByName && (
          <Descriptions.Item label={t("documents.dropbox.uploadedBy")}>
            <Space size={4}>
              <UserOutlined />
              <span>{doc.uploadedByName}</span>
            </Space>
          </Descriptions.Item>
        )}
      </Descriptions>

      {/* Liên kết nghiệp vụ */}
      <Title level={5} style={{ marginBottom: 12, fontSize: 14, fontWeight: 600 }}>
        {t("documents.dropbox.entityRelations")}
      </Title>
      <Descriptions size="small" column={1} bordered style={{ marginBottom: 20 }}>
        <Descriptions.Item label={t("documents.dropbox.loadRef")}>
          {doc.loadId ? (
            <Space>
              <LinkOutlined style={{ color: "#0284c7" }} />
              <Text copyable>{doc.loadId}</Text>
            </Space>
          ) : (
            "—"
          )}
        </Descriptions.Item>
        <Descriptions.Item label={t("documents.dropbox.truckRef")}>
          {doc.truckId ? (
            <Space>
              <LinkOutlined style={{ color: "#7c3aed" }} />
              <Text copyable>{doc.truckId}</Text>
            </Space>
          ) : (
            "—"
          )}
        </Descriptions.Item>
        <Descriptions.Item label={t("documents.dropbox.employeeRef")}>
          {doc.employeeId ? (
            <Space>
              <UserOutlined style={{ color: "#16a34a" }} />
              <Text copyable>{doc.employeeId}</Text>
            </Space>
          ) : (
            "—"
          )}
        </Descriptions.Item>
        {doc.dvirReportId && (
          <Descriptions.Item label="Báo cáo DVIR">
            <Text copyable>{doc.dvirReportId}</Text>
          </Descriptions.Item>
        )}
        {doc.accidentReportId && (
          <Descriptions.Item label="Báo cáo sự cố">
            <Text copyable>{doc.accidentReportId}</Text>
          </Descriptions.Item>
        )}
      </Descriptions>

      {/* Địa điểm & Vị trí ghi nhận */}
      {(doc.recipientName || doc.captureLatitude || doc.captureLongitude) && (
        <>
          <Title level={5} style={{ marginBottom: 12, fontSize: 14, fontWeight: 600 }}>
            {t("documents.dropbox.capturedLocation")}
          </Title>
          <Descriptions size="small" column={1} bordered style={{ marginBottom: 20 }}>
            {doc.recipientName && (
              <Descriptions.Item label="Người nhận ký">
                <Text strong>{doc.recipientName}</Text>
              </Descriptions.Item>
            )}
            {(doc.captureLatitude || doc.captureLongitude) && (
              <Descriptions.Item label="Tọa độ GPS">
                <Space>
                  <EnvironmentOutlined style={{ color: "#ef4444" }} />
                  <span>
                    {doc.captureLatitude}, {doc.captureLongitude}
                  </span>
                </Space>
              </Descriptions.Item>
            )}
          </Descriptions>
        </>
      )}

      {/* Mô tả & ghi chú */}
      {(doc.description || doc.notes) && (
        <>
          <Title level={5} style={{ marginBottom: 8, fontSize: 14, fontWeight: 600 }}>
            {t("documents.upload.description")}
          </Title>
          {doc.description && (
            <Paragraph
              style={{
                background: "#f8fafc",
                padding: 12,
                borderRadius: 8,
                fontSize: 13,
                marginBottom: 8,
              }}
            >
              {doc.description}
            </Paragraph>
          )}
          {doc.notes && (
            <Paragraph
              style={{
                background: "#fffbeb",
                padding: 12,
                borderRadius: 8,
                fontSize: 13,
                color: "#92400e",
              }}
            >
              <Text strong>Ghi chú:</Text> {doc.notes}
            </Paragraph>
          )}
        </>
      )}
    </Drawer>
  );
};

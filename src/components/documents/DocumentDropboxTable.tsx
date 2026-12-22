import React from "react";
import {
  Button,
  Popconfirm,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { useCallback, useMemo } from "react";
import {
  CloudDownloadOutlined,
  DeleteOutlined,
  EyeOutlined,
  InfoCircleOutlined,
  LinkOutlined,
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

const { Text } = Typography;

export interface DocumentDropboxTableProps {
  documents: Document[];
  loading?: boolean;
  deletingDocumentId?: string | null;
  onPreview: (doc: Document) => void;
  onDelete: (doc: Document) => void;
  onViewDocument?: (doc: Document) => void;
  onDownload?: (doc: Document) => void;
}

export const DocumentDropboxTable: React.FC<DocumentDropboxTableProps> = ({
  documents,
  loading = false,
  deletingDocumentId = null,
  onPreview,
  onDelete,
  onViewDocument,
  onDownload,
}) => {
  const { t, i18n } = useTranslation();

  const handleDownload = useCallback((doc: Document) => {
    if (onDownload) {
      onDownload(doc);
    } else {
      void downloadDocumentFile(doc);
    }
  }, [onDownload]);

  const handleView = useCallback((doc: Document) => {
    if (onViewDocument) {
      onViewDocument(doc);
    } else {
      onPreview(doc);
    }
  }, [onPreview, onViewDocument]);

  const columns: ColumnsType<Document> = useMemo(() => [
    {
      title: t("columns.documents.fileName"),
      dataIndex: "fileName",
      key: "fileName",
      render: (fileName: string, record: Document) => {
        const visual = getFileVisual(fileName, record.contentType, record.type);
        return (
          <Space size={12} align="center">
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: visual.bgColor,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {React.cloneElement(visual.icon as React.ReactElement, {
                style: { fontSize: 20, color: visual.color },
              })}
            </div>
            <div style={{ minWidth: 0, maxWidth: 260 }}>
              <Tooltip title={fileName} placement="topLeft">
                <Button
                  type="link"
                  onClick={() => handleView(record)}
                  style={{
                    display: "block",
                    maxWidth: "100%",
                    height: "auto",
                    padding: 0,
                    fontWeight: 600,
                    textAlign: "left",
                    overflow: "hidden",
                  }}
                >
                  <span className="table-cell-ellipsis" style={{ maxWidth: "100%" }}>
                    {fileName}
                  </span>
                </Button>
              </Tooltip>
              {record.originalFileName && record.originalFileName !== fileName && (
                <Tooltip title={record.originalFileName} placement="topLeft">
                  <Text
                    type="secondary"
                    className="table-cell-ellipsis"
                    style={{ fontSize: 11, display: "block", maxWidth: "100%" }}
                  >
                    {record.originalFileName}
                  </Text>
                </Tooltip>
              )}
            </div>
          </Space>
        );
      },
    },
    {
      title: t("columns.documents.type"),
      dataIndex: "type",
      key: "type",
      render: (type: string) => (
        <Tag color="blue" style={{ borderRadius: 4, fontWeight: 500, margin: 0 }}>
          {t(documentTypeLabelKey(type), { defaultValue: type })}
        </Tag>
      ),
    },
    {
      title: t("documents.dropbox.fileSize"),
      dataIndex: "fileSizeBytes",
      key: "fileSizeBytes",
      render: (size: number | null) => (
        <Text style={{ fontSize: 13, color: "#475569" }}>
          {formatFileSize(size)}
        </Text>
      ),
    },
    {
      title: t("documents.dropbox.entityRelations"),
      key: "relations",
      render: (_: unknown, record: Document) => (
        <Space size={4} wrap>
          {record.loadId && (
            <Tooltip title={`Chuyến hàng: ${record.loadId}`}>
              <Tag icon={<LinkOutlined />} color="cyan" style={{ borderRadius: 4, margin: 0 }}>
                Load: {record.loadId.slice(0, 8)}
              </Tag>
            </Tooltip>
          )}
          {record.truckId && (
            <Tooltip title={`Xe: ${record.truckId}`}>
              <Tag color="purple" style={{ borderRadius: 4, margin: 0 }}>
                Truck: {record.truckId.slice(0, 8)}
              </Tag>
            </Tooltip>
          )}
          {record.employeeId && (
            <Tooltip title={`Nhân viên: ${record.employeeId}`}>
              <Tag color="geekblue" style={{ borderRadius: 4, margin: 0 }}>
                NV: {record.employeeId.slice(0, 8)}
              </Tag>
            </Tooltip>
          )}
          {!record.loadId && !record.truckId && !record.employeeId && (
            <Text type="secondary" style={{ fontSize: 12 }}>—</Text>
          )}
        </Space>
      ),
    },
    {
      title: t("documents.dropbox.createdAt"),
      key: "date",
      render: (_: unknown, record: Document) => (
        <Text type="secondary" style={{ fontSize: 12 }}>
          {formatDateTime(record.capturedAt ?? record.createdAt, { locale: i18n.language })}
        </Text>
      ),
    },
    {
      title: t("columns.documents.status"),
      dataIndex: "status",
      key: "status",
      render: (status: string) => (
        <StatusTag
          label={t(`documents.status.${status}`, { defaultValue: status })}
          tone={statusTone(status)}
        />
      ),
    },
    {
      title: t("actions.title", { defaultValue: "Thao tác" }),
      key: "actions",
      align: "right",
      render: (_: unknown, record: Document) => (
        <Space size={4}>
          <Tooltip title="Xem trực tiếp trên web">
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined style={{ color: "#0284c7" }} />}
              onClick={() => handleView(record)}
              aria-label="Xem trực tiếp trên web"
            />
          </Tooltip>
          <Tooltip title={t("documents.dropbox.download", { defaultValue: "Tải xuống tài liệu" })}>
            <Button
              type="text"
              size="small"
              icon={<CloudDownloadOutlined style={{ color: "#16a34a" }} />}
              onClick={() => handleDownload(record)}
              aria-label={t("documents.dropbox.download")}
            />
          </Tooltip>
          <Tooltip title={t("documents.dropbox.viewDetails")}>
            <Button
              type="text"
              size="small"
              icon={<InfoCircleOutlined />}
              onClick={() => onPreview(record)}
              aria-label={t("documents.dropbox.viewDetails")}
            />
          </Tooltip>
          <Tooltip title={t("documents.dropbox.delete")}>
            <Popconfirm
              title={t("documents.dropbox.deleteConfirm")}
              onConfirm={() => onDelete(record)}
              okText={t("actions.confirm")}
              cancelText={t("actions.cancel")}
              okButtonProps={{
                loading: deletingDocumentId === record.id,
                disabled: deletingDocumentId === record.id,
              }}
            >
              <Button
                type="text"
                danger
                size="small"
                icon={<DeleteOutlined />}
                disabled={deletingDocumentId === record.id}
                aria-label={t("documents.dropbox.delete")}
              />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ], [deletingDocumentId, handleDownload, handleView, i18n.language, onDelete, onPreview, t]);

  return (
    <Table<Document>
      columns={columns}
      dataSource={documents}
      rowKey="id"
      loading={loading}
      pagination={false}
      scroll={{ x: "max-content" }}
      style={{
        borderRadius: 12,
        overflow: "hidden",
        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
      }}
    />
  );
};

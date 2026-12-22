import React from "react";
import {
  Button,
  Card,
  Dropdown,
  Modal,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import type { MenuProps } from "antd";
import {
  CloudDownloadOutlined,
  DeleteOutlined,
  EyeOutlined,
  InfoCircleOutlined,
  MoreOutlined,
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

export interface DocumentDropboxCardProps {
  document: Document;
  deleting?: boolean;
  onPreview: (doc: Document) => void;
  onDelete: (doc: Document) => void;
  onViewDocument?: (doc: Document) => void;
  onDownload?: (doc: Document) => void;
}

export const DocumentDropboxCard: React.FC<DocumentDropboxCardProps> = ({
  document: doc,
  deleting = false,
  onPreview,
  onDelete,
  onViewDocument,
  onDownload,
}) => {
  const { t, i18n } = useTranslation();
  const visual = getFileVisual(doc.fileName, doc.contentType, doc.type);

  const handleDownload = () => {
    if (onDownload) {
      onDownload(doc);
    } else {
      void downloadDocumentFile(doc);
    }
  };

  const handleView = () => {
    if (onViewDocument) {
      onViewDocument(doc);
    } else {
      onPreview(doc);
    }
  };

  const menuItems: MenuProps["items"] = [
    {
      key: "view-online",
      icon: <EyeOutlined style={{ color: "#0284c7" }} />,
      label: <strong>Xem trực tiếp trên web</strong>,
      onClick: handleView,
    },
    {
      key: "download",
      icon: <CloudDownloadOutlined style={{ color: "#16a34a" }} />,
      label: t("documents.dropbox.download", { defaultValue: "Tải xuống máy tính" }),
      onClick: handleDownload,
    },
    {
      key: "details",
      icon: <InfoCircleOutlined />,
      label: t("documents.dropbox.viewDetails"),
      onClick: () => onPreview(doc),
    },
    {
      type: "divider",
    },
    {
      key: "delete",
      icon: <DeleteOutlined />,
      danger: true,
      disabled: deleting,
      label: t("documents.dropbox.delete"),
      onClick: () => {
        Modal.confirm({
          title: t("documents.dropbox.deleteConfirm"),
          okText: t("actions.confirm"),
          cancelText: t("actions.cancel"),
          okButtonProps: { danger: true, loading: deleting, disabled: deleting },
          onOk: () => onDelete(doc),
        });
      },
    },
  ];

  return (
    <Card
      bordered
      style={{
        borderRadius: 14,
        borderColor: "#e2e8f0",
        background: "#ffffff",
        transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
      styles={{
        body: {
          padding: 16,
          display: "flex",
          flexDirection: "column",
          flex: 1,
        },
      }}
    >
      {/* Top Header: Badge định dạng & Dropdown hành động */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: visual.color,
            background: visual.bgColor,
            padding: "2px 8px",
            borderRadius: 6,
            letterSpacing: "0.5px",
          }}
        >
          {visual.badgeLabel}
        </span>

        <div>
          <Dropdown menu={{ items: menuItems }} trigger={["click"]} placement="bottomRight">
            <button
              type="button"
              aria-label={t("documents.dropbox.moreActions")}
              onClick={(event) => event.stopPropagation()}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 36,
                height: 36,
                border: 0,
                borderRadius: "50%",
                color: "#64748b",
                background: "transparent",
                cursor: "pointer",
              }}
            >
              <MoreOutlined aria-hidden="true" style={{ fontSize: 16 }} />
            </button>
          </Dropdown>
        </div>
      </div>

      {/* Biểu tượng file trung tâm - click mở xem trực tiếp */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleView}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleView();
          }
        }}
        title="Nhấn để xem tài liệu trực tiếp"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: 80,
          background: visual.bgColor,
          borderRadius: 10,
          marginBottom: 14,
          cursor: "pointer",
          transition: "transform 0.15s ease",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = "scale(1.02)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = "scale(1)";
        }}
      >
        {visual.icon}
      </div>

      {/* Thông tin tên file */}
      <Tooltip title={doc.fileName} placement="topLeft">
        <Button
          type="link"
          onClick={handleView}
          style={{
            padding: 0,
            textAlign: "left",
            maxWidth: "100%",
            height: "auto",
            fontSize: 14,
            lineHeight: "20px",
            fontWeight: 600,
            marginBottom: 6,
            overflow: "hidden",
          }}
        >
          <span className="table-cell-ellipsis" style={{ maxWidth: "100%" }}>
            {doc.fileName}
          </span>
        </Button>
      </Tooltip>

      {/* Phân loại và trạng thái */}
      <div style={{ marginBottom: 10, display: "flex", flexWrap: "wrap", gap: 4 }}>
        <Tag
          color="blue"
          style={{
            margin: 0,
            borderRadius: 4,
            fontSize: 11,
            fontWeight: 500,
            border: "none",
          }}
        >
          {t(documentTypeLabelKey(doc.type), { defaultValue: doc.type })}
        </Tag>
        <StatusTag
          label={t(`documents.status.${doc.status}`, { defaultValue: doc.status })}
          tone={statusTone(doc.status)}
        />
      </div>

      {/* Liên kết nghiệp vụ nếu có (Load, Truck, Employee) */}
      {(doc.loadId || doc.truckId || doc.employeeId) && (
        <div style={{ marginBottom: 10, display: "flex", flexWrap: "wrap", gap: 4 }}>
          {doc.loadId && (
            <Tag icon={<LinkOutlined />} color="cyan" style={{ margin: 0, fontSize: 10, borderRadius: 4 }}>
              Load: {doc.loadId.slice(0, 8)}
            </Tag>
          )}
          {doc.truckId && (
            <Tag color="purple" style={{ margin: 0, fontSize: 10, borderRadius: 4 }}>
              Truck: {doc.truckId.slice(0, 8)}
            </Tag>
          )}
        </div>
      )}

      {/* Chân thẻ: Dung lượng và Thời gian */}
      <div
        style={{
          marginTop: "auto",
          paddingTop: 10,
          borderTop: "1px solid #f1f5f9",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Text type="secondary" style={{ fontSize: 12, fontWeight: 500 }}>
          {formatFileSize(doc.fileSizeBytes)}
        </Text>
        <Text type="secondary" style={{ fontSize: 11 }}>
          {formatDateTime(doc.capturedAt ?? doc.createdAt, { locale: i18n.language })}
        </Text>
      </div>
    </Card>
  );
};

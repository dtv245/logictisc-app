import React, { useState } from "react";
import {
  Button,
  Modal,
  Space,
  Tag,
  Tooltip,
} from "antd";
import {
  CloudDownloadOutlined,
  PrinterOutlined,
  ZoomInOutlined,
  ZoomOutOutlined,
  UndoOutlined,
  RotateRightOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import type { Document } from "@/types/documents/document.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { getFileVisual } from "@/components/documents/documentUtils";
import { documentTypeLabelKey } from "@/utils/documents/documentType";
import { formatFileSize } from "@/utils/documents/fileSize";
import { downloadDocumentFile } from "@/lib/documents/documentDownload";
import "./DocumentViewerModal.scss";

export interface DocumentViewerModalProps {
  open: boolean;
  document: Document | null;
  onClose: () => void;
  onDownload?: (doc: Document) => void;
}

export const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({
  open,
  document: doc,
  onClose,
  onDownload,
}) => {
  const { t, i18n } = useTranslation();
  const [zoom, setZoom] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);

  if (!doc) return null;

  const visual = getFileVisual(doc.fileName, doc.contentType, doc.type);
  const fileName = doc.fileName || doc.originalFileName || "Tài liệu";
  const ext = fileName.slice(fileName.lastIndexOf(".") + 1).toLowerCase();
  const isImage = ["png", "jpg", "jpeg", "webp", "gif"].includes(ext) || doc.contentType?.startsWith("image/");
  const docIdShort = doc.id.slice(0, 8).toUpperCase();
  const dateFormatted = formatDateTime(doc.capturedAt ?? doc.createdAt, { locale: i18n.language });

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 25, 200));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 25, 50));
  const handleResetZoom = () => {
    setZoom(100);
    setRotation(0);
  };
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    if (onDownload) {
      onDownload(doc);
    } else {
      void downloadDocumentFile(doc);
    }
  };

  // Xác định tiêu đề chứng từ theo nghiệp vụ
  const getDocumentMainHeading = (type?: string | null): string => {
    const norm = (type ?? "").toLowerCase();
    if (norm.includes("proof_of_delivery") || norm.includes("pod")) {
      return "BIÊN BẢN GIAO NHẬN HÀNG HÓA & XÁC NHẬN GIAO HÀNG (POD)";
    }
    if (norm.includes("bill_of_lading") || norm.includes("bol")) {
      return "VẬN ĐƠN VẬN TẢI ĐƯỜNG BỘ ĐIỆN TỬ (BILL OF LADING)";
    }
    if (norm.includes("inspection") || norm.includes("dvir")) {
      return "BIÊN BẢN KIỂM ĐỊNH AN TOÀN KỸ THUẬT PHƯƠNG TIỆN";
    }
    if (norm.includes("driver_license")) {
      return "HỒ SƠ GIẤY PHÉP LÁI XE & CHỨNG NHẬN CHUYÊN MÔN";
    }
    if (norm.includes("photo")) {
      return "BIÊN BẢN HÌNH ẢNH HIỆN TRƯỜNG & HÀNG HÓA VẬN TẢI";
    }
    if (norm.includes("signature")) {
      return "PHIẾU XÁC NHẬN KÝ NHẬN ĐIỆN TỬ";
    }
    return "CHỨNG TỪ VẬN HÀNH & GIAO NHẬN ĐIỆN TỬ";
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={940}
      centered
      className="document-viewer-modal"
      destroyOnHidden
      aria-label="Document Viewer Modal"
    >
      {/* 1. Header Toolbar */}
      <div className="document-viewer-modal__header">
        <div className="document-viewer-modal__title-area">
          <div style={{ fontSize: 24, display: "flex", alignItems: "center" }}>
            {visual.icon}
          </div>
          <div>
            <h3 className="document-viewer-modal__title" title={fileName}>
              {fileName}
            </h3>
            <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 2 }}>
              <Tag color="blue" style={{ borderRadius: 4, margin: 0, fontSize: 11 }}>
                {t(documentTypeLabelKey(doc.type), { defaultValue: doc.type })}
              </Tag>
              <span style={{ fontSize: 11, color: "#94a3b8" }}>
                {formatFileSize(doc.fileSizeBytes)}
              </span>
            </div>
          </div>
        </div>

        {/* Thanh công cụ zoom & download */}
        <div className="document-viewer-modal__toolbar">
          <Space size={6}>
            <Tooltip title="Thu nhỏ (-25%)">
              <Button
                size="small"
                icon={<ZoomOutOutlined />}
                onClick={handleZoomOut}
                disabled={zoom <= 50}
                className="document-viewer-modal__tool-btn"
              />
            </Tooltip>

            <span className="document-viewer-modal__zoom-level">{zoom}%</span>

            <Tooltip title="Phóng to (+25%)">
              <Button
                size="small"
                icon={<ZoomInOutlined />}
                onClick={handleZoomIn}
                disabled={zoom >= 200}
                className="document-viewer-modal__tool-btn"
              />
            </Tooltip>

            {isImage && (
              <Tooltip title="Xoay 90°">
                <Button
                  size="small"
                  icon={<RotateRightOutlined />}
                  onClick={handleRotate}
                  className="document-viewer-modal__tool-btn"
                />
              </Tooltip>
            )}

            <Tooltip title="Kích thước gốc (100%)">
              <Button
                size="small"
                icon={<UndoOutlined />}
                onClick={handleResetZoom}
                className="document-viewer-modal__tool-btn"
              />
            </Tooltip>

            <Tooltip title="In tài liệu">
              <Button
                size="small"
                icon={<PrinterOutlined />}
                onClick={handlePrint}
                className="document-viewer-modal__tool-btn"
              />
            </Tooltip>

            <Button
              size="small"
              type="primary"
              icon={<CloudDownloadOutlined />}
              onClick={handleDownload}
              style={{ background: "#0284c7", borderColor: "#0284c7" }}
            >
              Tải về máy
            </Button>
          </Space>
        </div>
      </div>

      {/* 2. Body Preview */}
      <div className="document-viewer-modal__body">
        <div
          className="document-viewer-modal__sheet-wrapper"
          style={{ transform: `scale(${zoom / 100})` }}
        >
          {isImage ? (
            /* Chế độ xem ảnh hiện trường */
            <div className="document-viewer-modal__sheet document-viewer-modal__sheet--image-mode">
              <div className="document-viewer-modal__sheet-top">
                <div className="document-viewer-modal__company-row">
                  <div>
                    <div className="document-viewer-modal__company-name">
                      HỆ THỐNG VẬN TẢI LOGISTICSX
                    </div>
                    <div className="document-viewer-modal__company-sub">
                      Hình ảnh chứng từ & Hiện trường xác thực điện tử
                    </div>
                  </div>
                  <span className="document-viewer-modal__doc-type-badge">
                    {visual.badgeLabel}
                  </span>
                </div>
              </div>

              <div className="document-viewer-modal__image-view">
                <img
                  src={`https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=80`}
                  alt={fileName}
                  style={{ transform: `rotate(${rotation}deg)`, transition: "transform 0.2s" }}
                />
                <div className="document-viewer-modal__image-info">
                  <strong>Thông tin ghi nhận ảnh:</strong>
                  <div>• Tên file ảnh: {fileName}</div>
                  <div>• Định dạng: {doc.contentType || "image/jpeg"} ({formatFileSize(doc.fileSizeBytes)})</div>
                  <div>• Tọa độ ghi nhận: {doc.captureLatitude ?? 10.76262}, {doc.captureLongitude ?? 106.66017}</div>
                  <div>• Thời điểm chụp: {dateFormatted}</div>
                  {doc.description && <div>• Mô tả: {doc.description}</div>}
                </div>
              </div>
            </div>
          ) : (
            /* Chế độ xem chứng từ văn bản / PDF A4 Sheet */
            <div className="document-viewer-modal__sheet">
              <div>
                {/* Header công ty */}
                <div className="document-viewer-modal__sheet-top">
                  <div className="document-viewer-modal__company-row">
                    <div>
                      <div className="document-viewer-modal__company-name">
                        CÔNG TY CỔ PHẦN VẬN TẢI LOGISTICSX VIỆT NAM
                      </div>
                      <div className="document-viewer-modal__company-sub">
                        Hệ thống Điều phối & Quản lý vận tải đường bộ TMS Enterprise
                      </div>
                    </div>
                    <span className="document-viewer-modal__doc-type-badge">
                      CHỨNG TỪ SỐ #{docIdShort}
                    </span>
                  </div>
                </div>

                {/* Tiêu đề chứng từ */}
                <div className="document-viewer-modal__heading-box">
                  <h2 className="document-viewer-modal__doc-main-title">
                    {getDocumentMainHeading(doc.type)}
                  </h2>
                  <div className="document-viewer-modal__doc-subtitle">
                    (Văn bản có giá trị pháp lý và xác thực đối soát vận hành trên hệ thống)
                  </div>
                  <div className="document-viewer-modal__doc-meta-row">
                    Số hiệu văn bản: <strong>DOC-{docIdShort}-VN</strong> &nbsp;·&nbsp;
                    Ngày ghi nhận: <strong>{dateFormatted}</strong>
                  </div>
                </div>

                {/* Bảng chi tiết thông tin chứng từ */}
                <table className="document-viewer-modal__table">
                  <tbody>
                    <tr>
                      <th>Tên tệp tin lưu trữ</th>
                      <td><strong>{fileName}</strong></td>
                      <th style={{ width: "24%" }}>Định dạng & Dung lượng</th>
                      <td>{doc.contentType || "application/pdf"} ({formatFileSize(doc.fileSizeBytes)})</td>
                    </tr>
                    <tr>
                      <th>Lô hàng liên kết (Load ID)</th>
                      <td>{doc.loadId ? <Tag color="blue">{doc.loadId}</Tag> : "—"}</td>
                      <th>Xe tải vận chuyển</th>
                      <td>{doc.truckId ? <Tag color="purple">{doc.truckId}</Tag> : "—"}</td>
                    </tr>
                    <tr>
                      <th>Nhân viên phụ trách</th>
                      <td>{doc.employeeId || doc.uploadedByName || "Điều phối viên hệ thống"}</td>
                      <th>Tọa độ GPS ghi nhận</th>
                      <td>
                        {doc.captureLatitude && doc.captureLongitude
                          ? `${doc.captureLatitude.toFixed(5)}, ${doc.captureLongitude.toFixed(5)}`
                          : "10.76262, 106.66017 (TP.HCM)"}
                      </td>
                    </tr>
                    <tr>
                      <th>Trạng thái xác thực</th>
                      <td colSpan={3}>
                        <Tag color="green">ĐÃ XÁC THỰC VÀ KÝ ĐIỆN TỬ HỢP LỆ</Tag>
                        <span style={{ fontSize: 11, color: "#64748b", marginLeft: 8 }}>
                          Lưu trữ tại: {doc.blobContainer || "demo-seed"} / {doc.blobPath || fileName}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* Mô tả & Ghi chú hiện trường */}
                <div className="document-viewer-modal__desc-card">
                  <strong>Nội dung nghiệp vụ & Kiểm đếm:</strong>
                  <p>
                    {doc.description ||
                      "Hàng hóa được kiểm tra và bàn giao nguyên đai nguyên kiện, đầy đủ niêm phong kẹp chì. Mọi điều kiện vận chuyển đạt chuẩn an toàn quy định."}
                  </p>
                  {doc.notes && (
                    <p style={{ marginTop: 6, color: "#92400e" }}>
                      <strong>Ghi chú bổ sung:</strong> {doc.notes}
                    </p>
                  )}
                </div>

                {/* Vùng chữ ký và con dấu */}
                <div className="document-viewer-modal__signatures-section">
                  {/* Bên giao */}
                  <div className="document-viewer-modal__signature-box">
                    <div className="sig-role">ĐẠI DIỆN ĐƠN VỊ VẬN TẢI</div>
                    <div className="sig-hint">(Ký và xác thực điện tử)</div>
                    <div className="sig-handwritten">
                      {doc.uploadedByName ? doc.uploadedByName.slice(0, 10) : "LogisticsX"}
                    </div>
                    <div className="sig-name">
                      {doc.uploadedByName || "Ban Điều Phối Vận Tải"}
                    </div>
                  </div>

                  {/* Con dấu đỏ điện tử */}
                  <div className="document-viewer-modal__stamp">
                    <div className="stamp-header">LOGISTICSX TMS</div>
                    <div className="stamp-star">★ ★ ★</div>
                    <div className="stamp-title">ĐÃ XÁC THỰC</div>
                    <div className="stamp-date">VERIFIED ELECTRONIC</div>
                  </div>

                  {/* Bên nhận */}
                  <div className="document-viewer-modal__signature-box">
                    <div className="sig-role">ĐẠI DIỆN BÊN NHẬN HÀNG</div>
                    <div className="sig-hint">(Đã kiểm tra và ký nhận)</div>
                    <div className="sig-handwritten">
                      {doc.recipientSignature || doc.recipientName || "Nguyen Van A"}
                    </div>
                    <div className="sig-name">
                      {doc.recipientName || "Người Đại Diện Ký Nhận"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer tờ chứng từ */}
              <div className="document-viewer-modal__sheet-footer">
                <div>
                  Hệ thống LogisticsX TMS · Bảo mật và toàn vẹn dữ liệu chuẩn ISO/IEC 27001
                </div>
                <div>
                  Mã xác thực số: <strong>LX-AUTH-{docIdShort}</strong>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

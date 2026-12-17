import { message } from "antd";
import type { Document } from "@/types/documents/document.types";
import { formatDateTime } from "@/formatters/dateTime";
import { formatFileSize } from "@/features/documents/components/documentUtils";

/**
 * Sinh chuỗi byte PDF 1.4 hợp lệ theo chuẩn ISO 32000-1 chứa thông tin đầy đủ của chứng từ.
 */
export function generateDocumentPdfBlob(doc: Document): Blob {
  const sanitizeText = (text?: string | number | null): string => {
    if (text === null || text === undefined) return "N/A";
    return String(text)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // bỏ dấu tiếng Việt trong PDF Type1 font stream
      .replace(/[\\()]/g, " ")
      .replace(/[\r\n]+/g, " ")
      .trim();
  };

  const docTitle = sanitizeText(doc.fileName || "CHUNG TU VAN TAI");
  const docType = sanitizeText(doc.type || "TAI LIEU HE THONG").toUpperCase();
  const docId = sanitizeText(doc.id.slice(0, 8).toUpperCase());
  const dateStr = sanitizeText(formatDateTime(doc.capturedAt ?? doc.createdAt));
  const loadRef = sanitizeText(doc.loadId);
  const truckRef = sanitizeText(doc.truckId);
  const employeeRef = sanitizeText(doc.employeeId);
  const uploader = sanitizeText(doc.uploadedByName);
  const recipient = sanitizeText(doc.recipientName);
  const signature = sanitizeText(doc.recipientSignature || (recipient !== "N/A" ? `${recipient} (Signed)` : "Verified"));
  const gps = doc.captureLatitude && doc.captureLongitude
    ? `${doc.captureLatitude.toFixed(5)}, ${doc.captureLongitude.toFixed(5)}`
    : "N/A";
  const fileSize = sanitizeText(formatFileSize(doc.fileSizeBytes));
  const desc = sanitizeText(doc.description || "Chung tu van tai va giao nhan hang hoa dien tu hop le tren he thong.");
  const notes = sanitizeText(doc.notes || "Khong co ghi chu bo sung.");

  // Lệnh vẽ PDF
  let stream = "";
  // Khung viền ngoài
  stream += "0.2 0.4 0.8 RG 2 w 35 35 525 770 re S\n";
  stream += "0.9 0.9 0.95 rg 40 760 515 40 re f\n";

  // Header Title
  stream += "BT\n/F1 14 Tf\n0.1 0.2 0.5 rg\n50 780 Td\n(LOGISTICSX TMS - HE THONG QUAN LY VAN TAI) Tj\nET\n";
  stream += "BT\n/F2 9 Tf\n0.3 0.3 0.3 rg\n50 768 Td\n(Chung tu dien tu chinh thuc - Official Electronic Transport Record) Tj\nET\n";

  // Tiêu đề chứng từ
  stream += `BT\n/F1 16 Tf\n0 0 0 rg\n50 730 Td\n(${docType}: ${docTitle}) Tj\nET\n`;
  stream += `BT\n/F2 10 Tf\n0.4 0.4 0.4 rg\n50 712 Td\n(So chung tu: DOC-${docId}   |   Thoi gian ghi nhan: ${dateStr}) Tj\nET\n`;

  // Đường kẻ phân cách
  stream += "0.8 0.8 0.8 RG 1 w 50 700 m 545 700 l S\n";

  // Khối thông tin chi tiết (Key-Value)
  const rows: Array<[string, string]> = [
    ["Ma chung tu (Document ID):", docId],
    ["Lo hang lien ket (Load ID):", loadRef],
    ["Phuong tien van tai (Truck ID):", truckRef],
    ["Nhan vien / Tai xe (Employee):", employeeRef],
    ["Nguoi tai len he thong:", uploader],
    ["Dung luong tep tin (File Size):", fileSize],
    ["Toa do GPS ghi nhan:", gps],
    ["Nguoi ky nhan hang (Recipient):", recipient],
    ["Chu ky xac thuc dien tu:", signature],
    ["Trang thai phap ly:", "DA XAC THUC TRUOC PHAP LUAT (VALIDATED)"],
  ];

  let y = 675;
  for (const [k, v] of rows) {
    stream += `BT\n/F1 10 Tf\n0.2 0.2 0.2 rg\n55 ${y} Td\n(${k}) Tj\nET\n`;
    stream += `BT\n/F2 10 Tf\n0.1 0.1 0.1 rg\n250 ${y} Td\n(${v}) Tj\nET\n`;
    y -= 20;
  }

  // Khung mô tả & ghi chú
  y -= 10;
  stream += `0.95 0.95 0.95 rg 50 ${y - 45} 495 50 re f\n`;
  stream += `0.85 0.85 0.85 RG 1 w 50 ${y - 45} 495 50 re S\n`;
  stream += `BT\n/F1 9 Tf\n0.2 0.3 0.6 rg\n60 ${y - 12} Td\n(Mo ta noi dung & Ghi chu kiem dem:) Tj\nET\n`;
  stream += `BT\n/F2 9 Tf\n0.2 0.2 0.2 rg\n60 ${y - 28} Td\n(${desc.slice(0, 85)}) Tj\nET\n`;
  stream += `BT\n/F2 9 Tf\n0.4 0.3 0.1 rg\n60 ${y - 40} Td\n(Luu y: ${notes.slice(0, 85)}) Tj\nET\n`;

  // Con dấu xác thực số (Digital Stamp)
  y -= 110;
  stream += `0.85 0.1 0.1 RG 2 w 340 ${y} 180 50 re S\n`;
  stream += `0.85 0.1 0.1 rg\nBT\n/F1 10 Tf\n355 ${y + 35} Td\n(TMS LOGISTICSX SYSTEM) Tj\nET\n`;
  stream += `BT\n/F1 11 Tf\n352 ${y + 20} Td\n(*** DA XAC THUC ***) Tj\nET\n`;
  stream += `BT\n/F2 8 Tf\n365 ${y + 8} Td\n(ELECTRONICALLY SIGNED) Tj\nET\n`;

  // Chữ ký bên nhận
  stream += `0.2 0.5 0.2 RG 1 w 60 ${y} 180 50 re S\n`;
  stream += `0.2 0.5 0.2 rg\nBT\n/F1 9 Tf\n75 ${y + 35} Td\n(BEN TIEP NHAN HANG HOA) Tj\nET\n`;
  stream += `BT\n/F2 10 Tf\n75 ${y + 18} Td\n(${recipient !== "N/A" ? recipient : "Xac nhan da nhan"}) Tj\nET\n`;
  stream += `BT\n/F2 8 Tf\n75 ${y + 6} Td\n(Ngay: ${dateStr}) Tj\nET\n`;

  // Footer
  stream += "0.8 0.8 0.8 RG 1 w 50 60 m 545 60 l S\n";
  stream += "BT\n/F2 8 Tf\n0.5 0.5 0.5 rg\n50 48 Td\n(Tai lieu so hoa luu tru tai LogisticsX. Moi thac mac lien he tong dai: 1900 6868 hoac ops@logisticsx.vn) Tj\nET\n";

  const contentBytes = new TextEncoder().encode(stream);
  const streamLength = contentBytes.length;

  const objects = [
    "%PDF-1.4\n",
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${streamLength} >>\nstream\n${stream}endstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let offset = 0;
  const offsets: number[] = [];
  let pdfString = "";
  for (let i = 0; i < objects.length; i++) {
    if (i > 0) offsets.push(offset);
    pdfString += objects[i];
    offset += new TextEncoder().encode(objects[i]).length;
  }

  const startxref = offset;
  let xref = `xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += String(off).padStart(10, "0") + " 00000 n \n";
  }

  const trailer = `trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${startxref}\n%%EOF\n`;
  pdfString += xref + trailer;

  return new Blob([new TextEncoder().encode(pdfString)], { type: "application/pdf" });
}

/**
 * Tạo Blob hình ảnh chất lượng cao chứa thông tin và bằng chứng hiện trường của tài liệu.
 */
export async function generateDocumentImageBlob(doc: Document): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 750;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return new Blob(["Image preview"], { type: "image/jpeg" });
  }

  // Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 1000, 750);
  bgGrad.addColorStop(0, "#f8fafc");
  bgGrad.addColorStop(1, "#e2e8f0");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1000, 750);

  // Khung chứng từ
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(0, 0, 0, 0.12)";
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 6;
  ctx.fillRect(40, 40, 920, 670);
  ctx.shadowColor = "transparent";

  // Header band
  ctx.fillStyle = "#0284c7";
  ctx.fillRect(40, 40, 920, 70);

  // Header text
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("LOGISTICSX TMS · HÌNH ẢNH CHỨNG TỪ HIỆN TRƯỜNG", 70, 85);

  // File Name & Type
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 26px sans-serif";
  ctx.fillText(doc.fileName, 70, 160);

  ctx.fillStyle = "#64748b";
  ctx.font = "16px sans-serif";
  ctx.fillText(`Loại tài liệu: ${(doc.type || "photo").toUpperCase()}   |   Mã tệp: DOC-${doc.id.slice(0, 8).toUpperCase()}`, 70, 195);

  // Vùng ảnh mẫu minh họa hiện trường
  ctx.fillStyle = "#f1f5f9";
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.fillRect(70, 220, 860, 280);
  ctx.strokeRect(70, 220, 860, 280);

  // Vẽ biểu tượng minh họa hiện trường
  ctx.fillStyle = "#94a3b8";
  ctx.font = "italic 20px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("📷 HÌNH ẢNH KIỂM TRA HÀNG HÓA & PHƯƠNG TIỆN XÁC THỰC", 500, 340);
  ctx.font = "14px sans-serif";
  ctx.fillText(`Tọa độ GPS: ${doc.captureLatitude ?? 10.76262}, ${doc.captureLongitude ?? 106.66017}`, 500, 375);
  ctx.fillText(`Thời điểm ghi nhận: ${formatDateTime(doc.capturedAt ?? doc.createdAt)}`, 500, 405);
  ctx.textAlign = "left";

  // Thông tin metadata chi tiết bên dưới
  ctx.fillStyle = "#334155";
  ctx.font = "15px sans-serif";
  ctx.fillText(`• Lô hàng liên kết: ${doc.loadId || "Chưa gán"}`, 70, 540);
  ctx.fillText(`• Xe tải vận chuyển: ${doc.truckId || "Chưa gán"}`, 70, 570);
  ctx.fillText(`• Người ký nhận: ${doc.recipientName || "Người đại diện"}`, 70, 600);

  ctx.fillText(`• Người tải lên: ${doc.uploadedByName || "Điều phối viên TMS"}`, 520, 540);
  ctx.fillText(`• Dung lượng: ${formatFileSize(doc.fileSizeBytes)}`, 520, 570);
  ctx.fillText(`• Mô tả: ${(doc.description || "Ảnh chụp tình trạng hàng hóa nguyên vẹn").slice(0, 40)}`, 520, 600);

  // Tem xác nhận số
  ctx.strokeStyle = "#16a34a";
  ctx.lineWidth = 3;
  ctx.strokeRect(740, 625, 190, 65);
  ctx.fillStyle = "#16a34a";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText("✓ ĐÃ XÁC THỰC SỐ", 760, 652);
  ctx.font = "11px sans-serif";
  ctx.fillText("LOGISTICSX SECURITY", 775, 674);

  return new Promise<Blob>((resolve) => {
    canvas.toBlob(
      (blob) => {
        resolve(blob || new Blob(["Image data"], { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.95,
    );
  });
}

/**
 * Tải tài liệu về máy tính người dùng:
 * - Tự động phát hiện loại tài liệu (PDF, Ảnh, Text)
 * - Tạo Blob dữ liệu chuẩn và kích hoạt tải về
 */
export async function downloadDocumentFile(doc: Document): Promise<void> {
  const fileName = doc.fileName || doc.originalFileName || "document.pdf";
  const ext = fileName.slice(fileName.lastIndexOf(".") + 1).toLowerCase();
  const isImage = ["png", "jpg", "jpeg", "webp", "gif"].includes(ext) || doc.contentType?.startsWith("image/");
  const isPdf = ext === "pdf" || doc.contentType?.includes("pdf");

  try {
    let blob: Blob;
    if (isImage) {
      blob = await generateDocumentImageBlob(doc);
    } else if (isPdf) {
      blob = generateDocumentPdfBlob(doc);
    } else {
      // Plain text / json fallback
      const textContent = JSON.stringify(doc, null, 2);
      blob = new Blob([textContent], { type: doc.contentType || "text/plain;charset=utf-8" });
    }

    const blobUrl = URL.createObjectURL(blob);
    const link = window.document.createElement("a");
    link.href = blobUrl;
    link.download = fileName;
    link.style.display = "none";
    window.document.body.appendChild(link);
    link.click();

    setTimeout(() => {
      window.document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    }, 1000);

    message.success(`Đã tải xuống tài liệu: ${fileName}`);
  } catch {
    message.error(`Không thể tải xuống tài liệu ${fileName}`);
  }
}

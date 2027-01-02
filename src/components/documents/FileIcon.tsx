/** Biểu tượng theo loại tệp: PDF màu đỏ, ảnh màu xanh. */
import { theme } from "antd";

import { FileImage, FileText, Paperclip } from "lucide-react";
import type { Document } from "@/types/documents/document.types";
import { fileKind } from "@/utils/documents/documentDisplay";

export const FileIcon = ({ document, size }: { document: Document; size: number }) => {
  const { token } = theme.useToken();
  const [Icon, color] = {
    image: [FileImage, token.colorPrimary] as const,
    other: [Paperclip, token.colorTextSecondary] as const,
    pdf: [FileText, token.colorError] as const,
  }[fileKind(document)];
  return <Icon aria-hidden style={{ color, fontSize: size }} />;
};

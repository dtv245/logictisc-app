/** Biểu tượng theo loại tệp: PDF màu đỏ, ảnh màu xanh. */
import { CameraOutlined, FilePdfOutlined, FileTextOutlined } from "@ant-design/icons";
import { theme } from "antd";

import type { Document } from "@/types/documents/document.types";
import { fileKind } from "@/utils/documents/documentDisplay";

export const FileIcon = ({ document, size }: { document: Document; size: number }) => {
  const { token } = theme.useToken();
  const [Icon, color] = {
    image: [CameraOutlined, token.colorPrimary] as const,
    other: [FileTextOutlined, token.colorTextSecondary] as const,
    pdf: [FilePdfOutlined, token.colorError] as const,
  }[fileKind(document)];
  return <Icon aria-hidden style={{ color, fontSize: size }} />;
};

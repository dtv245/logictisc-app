/** Các ô của danh sách tài liệu. */
import { Flex } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { FileIcon } from "@/components/documents/FileIcon";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { useQuickViewParam } from "@/hooks/crud/useQuickViewParam";
import type { Document } from "@/types/documents/document.types";
import { documentState, documentTypeLabel, fileSize } from "@/utils/documents/documentDisplay";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

interface DocumentCellProps {
  document: Document;
}

export const DocumentFileCell = ({ document }: DocumentCellProps) => {
  const { i18n, t } = useTranslation();
  const { viewLink } = useQuickViewParam();
  const { fileName, fileSizeBytes, id, type } = document;
  return (
    <Flex align="center" gap={12}>
      <FileIcon document={document} size={20} />
      <TwoLineCell
        main={<Link className="table-number-link" {...viewLink(id)}>{fileName}</Link>}
        sub={`${documentTypeLabel(type, t)}, ${fileSize(fileSizeBytes, toIntlLocale(i18n.language))}`}
      />
    </Flex>
  );
};

export const DocumentUploaderCell = ({ document: { capturedAt, uploadedByName } }: DocumentCellProps) => {
  const { dayTime } = useLoadFormat();
  return <TwoLineCell main={uploadedByName?.trim() || "—"} sub={capturedAt ? dayTime(capturedAt) : undefined} />;
};

export const DocumentStatusCell = ({ document }: DocumentCellProps) => {
  const { t } = useTranslation();
  return <StatusTag {...documentState(document, t)} />;
};

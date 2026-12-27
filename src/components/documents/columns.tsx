/** Cột của danh sách tài liệu. */
import { createCrudColumns } from "@/components/crud/crudColumns";
import { DocumentFileCell, DocumentStatusCell, DocumentUploaderCell } from "@/components/documents/DocumentListCells";
import { DocumentOwnerLink } from "@/components/documents/DocumentOwnerLink";
import type { Document } from "@/types/documents/document.types";

export const documentColumns = createCrudColumns<Document>(
  "documents",
  [
    {
      dataIndex: "fileName",
      titleKey: "documents.columns.file",
      sorter: true,
      render: (_, document) => <DocumentFileCell document={document} />,
    },
    {
      dataIndex: "ownerType",
      titleKey: "documents.columns.owner",
      render: (_, document) => <DocumentOwnerLink document={document} />,
    },
    {
      dataIndex: "uploadedByName",
      titleKey: "documents.columns.uploader",
      render: (_, document) => <DocumentUploaderCell document={document} />,
    },
    {
      dataIndex: "expiryStatus",
      titleKey: "documents.columns.status",
      render: (_, document) => <DocumentStatusCell document={document} />,
    },
  ],
  { renderActions: null },
);

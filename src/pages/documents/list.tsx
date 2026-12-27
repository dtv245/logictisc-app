/** Danh sách tài liệu: chứng từ của đơn hàng, xe và tài xế. */
import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { documentColumns } from "@/components/documents/columns";
import { DocumentQuickView } from "@/components/documents/DocumentQuickView";
import type { Document } from "@/types/documents/document.types";

export const DocumentList = () => (
  <ResourceListPage<Document>
    columns={documentColumns}
    quickView={(props) => <DocumentQuickView {...props} />}
    resource="documents"
  />
);

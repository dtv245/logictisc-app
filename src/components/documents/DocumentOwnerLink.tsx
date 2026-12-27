/** Hồ sơ gốc của một tài liệu: số đơn, biển số xe hoặc tên tài xế. */
import { Link } from "react-router-dom";

import { useDocumentOwner } from "@/hooks/documents/useDocumentOwner";
import type { Document } from "@/types/documents/document.types";

export const DocumentOwnerLink = ({ document }: { document: Document }) => {
  const owner = useDocumentOwner(document);
  if (!owner) return <span className="table-cell-empty">—</span>;
  return owner.to ? <Link to={owner.to}>{owner.name}</Link> : <>{owner.name}</>;
};

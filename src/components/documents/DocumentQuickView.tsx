/** Ngăn xem một tài liệu: thông tin của tệp và hồ sơ gốc. Backend chưa trả nội dung tệp nên chưa xem trước được. */
import { Alert, Descriptions, Flex, theme, Typography } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { ResourceDeleteButton } from "@/components/crud/ResourceDeleteButton";
import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { DocumentOwnerLink } from "@/components/documents/DocumentOwnerLink";
import { FileIcon } from "@/components/documents/FileIcon";
import { AsyncStateView } from "@/components/ui/AsyncState";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { StatusTag } from "@/components/ui/StatusTag";
import { useDocumentOwner } from "@/hooks/documents/useDocumentOwner";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { useQuickViewRecord } from "@/hooks/crud/useQuickViewRecord";
import type { Document } from "@/types/documents/document.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { resolveAsyncState } from "@/utils/http/asyncStateModel";
import { documentState, documentTypeLabel, fileSize, isDocumentDeletable } from "@/utils/documents/documentDisplay";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

const DocumentInfo = ({ document }: { document: Document }) => {
  const { i18n, t } = useTranslation();
  const { token } = theme.useToken();
  const { dayTime } = useLoadFormat();
  const locale = toIntlLocale(i18n.language);
  const { captureLatitude, captureLongitude, capturedAt, expiryDate, fileName, originalFileName } = document;
  const degrees = (value: number) => value.toLocaleString(locale, { maximumFractionDigits: 4 });

  // Dòng không có dữ liệu thì bỏ: mỗi loại tệp chỉ có một phần các thông tin này.
  const rows: [key: string, value: ReactNode][] = [
    ["owner", <DocumentOwnerLink document={document} key="owner" />],
    ["type", documentTypeLabel(document.type, t)],
    ["recipient", document.recipientName?.trim()],
    ["capturedAt", capturedAt && dayTime(capturedAt)],
    [
      "place",
      captureLatitude != null && captureLongitude != null && `${degrees(captureLatitude)}; ${degrees(captureLongitude)}`,
    ],
    ["expiry", expiryDate && formatDateOnly(expiryDate, { locale })],
    ["uploader", document.uploadedByName?.trim()],
    ["size", fileSize(document.fileSizeBytes, locale)],
    ["originalName", originalFileName !== fileName && originalFileName],
    ["description", document.description?.trim()],
    ["notes", document.notes?.trim()],
  ];

  return (
    <Flex gap={24} vertical>
      <Flex
        align="center"
        gap={12}
        justify="center"
        style={{ background: token.colorFillTertiary, borderRadius: token.borderRadiusLG, padding: token.paddingLG }}
        vertical
      >
        <FileIcon document={document} size={48} />
        <Typography.Text type="secondary">{t("documents.noContent")}</Typography.Text>
      </Flex>
      <Descriptions
        className="resource-detail-view"
        column={1}
        items={rows
          .filter(([, children]) => children)
          .map(([key, children]) => ({ children, key, label: t(`documents.info.${key}`) }))}
        size="small"
      />
      {isDocumentDeletable(document) ? null : <Alert message={t("documents.podLocked")} showIcon type="info" />}
    </Flex>
  );
};

const DocumentActions = ({ document, onDeleted }: { document: Document; onDeleted: () => void }) => {
  const owner = useDocumentOwner(document);
  return (
    <>
      {getResourceCapabilities("documents").delete && isDocumentDeletable(document) ? (
        <ResourceDeleteButton
          icon={null}
          onSuccess={onDeleted}
          record={document}
          resource="documents"
          style={{ marginInlineEnd: "auto" }}
        />
      ) : null}
      {owner?.to ? <LinkButton to={owner.to} type="primary">{owner.openLabel}</LinkButton> : null}
    </>
  );
};

interface DocumentQuickViewProps {
  /** Tài liệu đang xem; bỏ trống là ngăn đóng. */
  id?: string;
  onClose: () => void;
}

export const DocumentQuickView = ({ id, onClose }: DocumentQuickViewProps) => {
  const { t } = useTranslation();
  const { isForbidden, query, record: document } = useQuickViewRecord<Document>("documents", id);

  return (
    <QuickViewDrawer
      footer={document ? <DocumentActions document={document} onDeleted={onClose} /> : null}
      onClose={onClose}
      open={Boolean(id)}
      tag={document ? <StatusTag {...documentState(document, t)} /> : null}
      title={document?.fileName ?? t("documents.title")}
    >
      {isForbidden ? (
        <ForbiddenState />
      ) : (
        <AsyncStateView
          errorDescription={query.error ? apiErrorText(query.error, t, t("crud.loadError")) : undefined}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
          state={resolveAsyncState<Document>({
            data: document,
            error: query.error,
            isEmpty: () => false,
            isLoading: query.isLoading,
          })}
        >
          {(loaded) => <DocumentInfo document={loaded} />}
        </AsyncStateView>
      )}
    </QuickViewDrawer>
  );
};

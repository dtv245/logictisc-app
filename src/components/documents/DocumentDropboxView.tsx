import React, { useCallback, useMemo, useState } from "react";
import {
  Button,
  Card,
  Col,
  Empty,
  Alert,
  Pagination,
  Row,
  Skeleton,
  Typography,
  message,
} from "antd";
import { useDelete } from "@refinedev/core";
import { useTranslation } from "react-i18next";

import { apiErrorText } from "@/utils/apiErrorText";
import type { Document } from "@/types/documents/document.types";
import {
  filterAndSortDocuments,
  summarizeDocuments,
  type DocumentSort,
} from "@/utils/documents/documentLibrary";
import type { ApiError } from "@/types/api.types";
import { DocumentStatsBar } from "@/components/documents/DocumentStatsBar";
import { DocumentDropboxDropzone } from "@/components/documents/DocumentDropboxDropzone";
import { DocumentDropboxCard } from "@/components/documents/DocumentDropboxCard";
import { DocumentDropboxTable } from "@/components/documents/DocumentDropboxTable";
import { DocumentDropboxDrawer } from "@/components/documents/DocumentDropboxDrawer";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";
import { useDebouncedSearch } from "@/hooks/useDebouncedSearch";
import { createListPaginationConfig } from "@/constants/pagination";
import { DOCUMENT_CATEGORY_OPTIONS } from "@/components/documents/documentUtils";
import { DocumentsHeader } from "@/components/documents/DocumentsHeader";
import { DocumentFilterCard } from "@/components/documents/DocumentFilterCard";
import "./DocumentDropboxView.scss";

const { Text, Title } = Typography;

export const DocumentDropboxView: React.FC = () => {
  const { t } = useTranslation();

  // Chế độ xem: grid (lưới dạng thẻ Dropbox) hoặc list (bảng danh sách)
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Tìm kiếm cục bộ theo từ khóa
  const [searchKeyword, setSearchKeyword] = useState<string>("");

  // Phân loại danh mục được chọn
  // Type/status filters use fields supported by GET /api/documents.

  // Sắp xếp
  const [sortBy, setSortBy] = useState<DocumentSort>("newest");
  const debouncedSearchKeyword = useDebouncedSearch(searchKeyword, 350);

  // File chi tiết đang mở trong Drawer
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [deletingDocumentId, setDeletingDocumentId] = useState<string | null>(null);

  // File đang mở trong Modal xem trực tiếp trên web

  // Hook Refine useTable đồng bộ URL (?pageSize=10&current=1)
  const {
    tableProps,
    tableQueryResult,
    current,
    setCurrent,
    pageSize,
    setPageSize,
    filters,
    setFilters,
  } = usePaginatedTable<Document, ApiError>({
    resource: "documents",
  });

  const selectedCategory = String(
    filters.find((filter) => "field" in filter && filter.field === "type" && "value" in filter)?.value ?? "all",
  );
  const selectedStatus = String(
    filters.find((filter) => "field" in filter && filter.field === "status" && "value" in filter)?.value ?? "all",
  );
  const updateDocumentFilter = (field: "type" | "status", value: string) => {
    const nextFilters = filters.filter((filter) => !("field" in filter && filter.field === field));
    if (value !== "all") nextFilters.push({ field, operator: "eq", value });
    setFilters(nextFilters, "replace");
    setCurrent(1);
  };

  // Hook xóa tài liệu
  const { mutateAsync: deleteDocument } = useDelete();
  const refetchTable = tableQueryResult.refetch;

  // Toàn bộ documents từ kết quả API
  const rawDocuments = useMemo(
    () => (tableProps.dataSource as Document[]) || [],
    [tableProps.dataSource],
  );
  const isLoading = tableQueryResult.isLoading;
  const isFetching = tableQueryResult.isFetching;

  const paginationTotal =
    tableProps.pagination && typeof tableProps.pagination === "object"
      ? (tableProps.pagination.total ?? rawDocuments.length)
      : rawDocuments.length;

  // Thống kê nhanh
  const stats = useMemo(
    () => summarizeDocuments(rawDocuments, paginationTotal),
    [rawDocuments, paginationTotal],
  );

  // Lọc và sắp xếp danh sách tài liệu hiển thị
  const filteredDocuments = useMemo(
    () => filterAndSortDocuments(rawDocuments, debouncedSearchKeyword, sortBy),
    [rawDocuments, debouncedSearchKeyword, sortBy],
  );

  // Hành động xem chi tiết
  const handlePreview = useCallback((doc: Document) => {
    setSelectedDoc(doc);
    setDrawerOpen(true);
  }, []);

  // Hành động xóa tài liệu
  const handleDelete = useCallback(async (doc: Document): Promise<boolean> => {
    setDeletingDocumentId(doc.id);
    try {
      await deleteDocument({
        resource: "documents",
        id: doc.id,
        mutationMode: "pessimistic",
        successNotification: false,
        errorNotification: false,
      });
    } catch (err) {
      message.error(apiErrorText(err, t, t("documents.dropbox.deleteFailed")));
      setDeletingDocumentId(null);
      return false;
    }

    message.success(t("documents.dropbox.deleteSuccess"));
    if (selectedDoc?.id === doc.id) {
      setDrawerOpen(false);
      setSelectedDoc(null);
    }
    try {
      await refetchTable();
    } catch {
      message.error(t("queryError.description"));
    } finally {
      setDeletingDocumentId(null);
    }
    return true;
  }, [deleteDocument, refetchTable, selectedDoc?.id, t]);

  return (
    <div className="documents-dropbox-view" style={{ maxWidth: 1400, margin: "0 auto", padding: "16px 20px 40px" }}>
      {/* 1. Header & Breadcrumb */}
      <DocumentsHeader
        isFetching={isFetching}
        setViewMode={setViewMode}
        onRefresh={() => void tableQueryResult.refetch()}
        viewMode={viewMode}
      />

      {/* 2. Thẻ chỉ số & Dung lượng Dropbox */}
      <DocumentStatsBar
        totalDocuments={stats.totalDocuments}
        totalSizeBytes={stats.totalSizeBytes}
        transportCount={stats.transportCount}
        fleetCount={stats.fleetCount}
        activeCount={stats.activeCount}
        loading={isLoading && rawDocuments.length === 0}
        scopeNote={t("documents.dropbox.statsScope")}
      />

      {tableQueryResult.isError && (
        <Alert
          type="error"
          showIcon
          message={t("queryError.title")}
          description={tableQueryResult.error?.message || t("queryError.description")}
          action={
            <Button size="small" onClick={() => void tableQueryResult.refetch()} disabled={isFetching}>
              {t("actions.retry")}
            </Button>
          }
          style={{ marginBottom: 16 }}
        />
      )}

      {/* 3. Khu vực Kéo thả tệp tin (Dropbox Dropzone) */}
      <DocumentDropboxDropzone
        onFileSelect={(file) => {
          message.info(t("notifications.toasts.fileSelected", { name: file.name }));
        }}
      />

      {/* 4. Thanh lọc danh mục nhanh (Category Pills) */}
      <div
        style={{
          display: "flex",
          gap: 8,
          overflowX: "auto",
          paddingBottom: 12,
          marginBottom: 16,
          scrollbarWidth: "thin",
        }}
      >
        {DOCUMENT_CATEGORY_OPTIONS.map((cat) => {
          const isSelected = selectedCategory === cat.value;
          return (
            <Button
              key={cat.key}
              type={isSelected ? "primary" : "default"}
              icon={cat.icon}
              onClick={() => updateDocumentFilter("type", cat.value)}
              style={{
                borderRadius: 20,
                fontSize: 13,
                fontWeight: isSelected ? 600 : 400,
                flexShrink: 0,
                borderColor: isSelected ? "#2563eb" : "#e2e8f0",
                background: isSelected ? "#2563eb" : "#ffffff",
                boxShadow: isSelected ? "0 2px 6px rgba(37, 99, 235, 0.25)" : "none",
              }}
            >
              {t(cat.labelKey)}
            </Button>
          );
        })}
      </div>

      {/* 5. Toolbar tìm kiếm, lọc trạng thái và sắp xếp */}
      <DocumentFilterCard
        searchKeyword={searchKeyword}
        selectedStatus={selectedStatus}
        setSearchKeyword={setSearchKeyword}
        setSortBy={setSortBy}
        sortBy={sortBy}
        updateDocumentFilter={updateDocumentFilter}
      />

      <Typography.Text type="secondary" style={{ display: "block", marginBottom: 16 }}>
        {t("documents.dropbox.filterScope")}
      </Typography.Text>

      {/* 6. Nội dung hiển thị tài liệu (Grid hoặc List) */}
      {tableQueryResult.isError && rawDocuments.length === 0 ? null : isLoading && rawDocuments.length === 0 ? (
        <Row gutter={[16, 16]}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Col xs={24} sm={12} md={8} lg={6} key={i}>
              <Card style={{ borderRadius: 14 }}>
                <Skeleton active avatar paragraph={{ rows: 3 }} />
              </Card>
            </Col>
          ))}
        </Row>
      ) : filteredDocuments.length === 0 ? (
        <Card
          variant="borderless"
          style={{
            borderRadius: 14,
            padding: "48px 20px",
            textAlign: "center",
            background: "#ffffff",
          }}
        >
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <div>
                <Title level={5} style={{ color: "#475569", marginBottom: 4 }}>
                  {searchKeyword.trim() || selectedCategory !== "all" || selectedStatus !== "all"
                    ? t("asyncState.emptyFilteredTitle")
                    : t("documents.dropbox.emptyTitle")}
                </Title>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  {searchKeyword.trim() || selectedCategory !== "all" || selectedStatus !== "all"
                    ? t("asyncState.emptyFilteredDescription")
                    : t("documents.dropbox.emptyDescription")}
                </Text>
              </div>
            }
          />
        </Card>
      ) : viewMode === "grid" ? (
        <Row gutter={[16, 16]}>
          {filteredDocuments.map((doc) => (
            <Col xs={24} sm={12} md={8} lg={6} key={doc.id}>
              <DocumentDropboxCard
                document={doc}
                deleting={deletingDocumentId === doc.id}
                onPreview={handlePreview}
                onDelete={handleDelete}
              />
            </Col>
          ))}
        </Row>
      ) : (
        <DocumentDropboxTable
          documents={filteredDocuments}
          loading={isFetching}
          deletingDocumentId={deletingDocumentId}
          onPreview={handlePreview}
          onDelete={handleDelete}
        />
      )}

      {/* 7. Phân trang đồng bộ URL (?pageSize=10&current=1) */}
      <div
        style={{
          marginTop: 28,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <Text type="secondary" style={{ fontSize: 13 }}>
          Hiển thị {filteredDocuments.length} trên tổng số {paginationTotal} tài liệu
        </Text>

        <Pagination
          {...createListPaginationConfig(t)}
          current={current}
          pageSize={pageSize}
          total={paginationTotal}
          onChange={(page, newPageSize) => {
            if (newPageSize !== pageSize) setPageSize(newPageSize);
            setCurrent(newPageSize === pageSize ? page : 1);
          }}
        />
      </div>

      {/* 8. Slide Drawer xem chi tiết tài liệu (Dropbox file inspector) */}
      <DocumentDropboxDrawer
        open={drawerOpen}
        document={selectedDoc}
        onClose={() => {
          setDrawerOpen(false);
          setSelectedDoc(null);
        }}
        onDelete={handleDelete}
        deletePending={Boolean(selectedDoc && deletingDocumentId === selectedDoc.id)}
      />
    </div>
  );
};

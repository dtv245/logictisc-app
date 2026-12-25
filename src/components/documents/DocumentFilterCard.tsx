import { Card, Col, Input, Row, Select, Space } from "antd";
import { FilterOutlined, SearchOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import type { Dispatch, SetStateAction } from "react";

import type { DocumentSort } from "@/utils/documents/documentLibrary";

interface DocumentFilterCardProps {
  searchKeyword: string;
  selectedStatus: string;
  setSearchKeyword: Dispatch<SetStateAction<string>>;
  setSortBy: Dispatch<SetStateAction<DocumentSort>>;
  sortBy: DocumentSort;
  updateDocumentFilter: (field: "type" | "status", value: string) => void;
}

/** Ô tìm kiếm, lọc trạng thái và sắp xếp. */
export const DocumentFilterCard = ({
  searchKeyword,
  selectedStatus,
  setSearchKeyword,
  setSortBy,
  sortBy,
  updateDocumentFilter,
}: DocumentFilterCardProps) => {
  const { t } = useTranslation();

  return (
    <Card
      variant="borderless"
      style={{
        borderRadius: 12,
        marginBottom: 20,
        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        background: "#ffffff",
      }}
      styles={{ body: { padding: "14px 18px" } }}
    >
      <Row gutter={[16, 12]} align="middle" justify="space-between">
        <Col xs={24} md={10} lg={8}>
          <Input
            prefix={<SearchOutlined style={{ color: "#94a3b8" }} />}
            placeholder={t("documents.dropbox.searchPlaceholder")}
            aria-label={t("documents.dropbox.searchPlaceholder")}
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            allowClear
            style={{ borderRadius: 8 }}
          />
        </Col>

        <Col xs={24} md={14} lg={12}>
          <Space
            size={12}
            style={{ width: "100%", justifyContent: "flex-end" }}
            wrap
          >
            <Space size={6}>
              <FilterOutlined style={{ color: "#64748b" }} />
              <Select
                value={selectedStatus}
                onChange={(value) => updateDocumentFilter("status", value)}
                style={{ width: 150 }}
                options={[
                  { value: "all", label: t("documents.dropbox.allStatuses") },
                  { value: "active", label: t("documents.status.active") },
                  { value: "archived", label: t("documents.status.archived") },
                  { value: "deleted", label: t("documents.status.deleted") },
                ]}
              />
            </Space>

            <Select
              value={sortBy}
              onChange={setSortBy}
              style={{ width: 170 }}
              options={[
                { value: "newest", label: t("documents.dropbox.sortNewest") },
                { value: "oldest", label: t("documents.dropbox.sortOldest") },
                { value: "nameAsc", label: t("documents.dropbox.sortNameAsc") },
                { value: "sizeDesc", label: t("documents.dropbox.sortSizeDesc") },
              ]}
            />
          </Space>
        </Col>
      </Row>
    </Card>
  );
};

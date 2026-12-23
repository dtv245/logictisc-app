import { Breadcrumb, Button, Segmented, Space, Tag, Typography } from "antd";
import {
  AppstoreOutlined,
  CloudOutlined,
  HomeOutlined,
  ReloadOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";
import type { Dispatch, SetStateAction } from "react";

const { Title, Text } = Typography;

interface DocumentsHeaderProps {
  isFetching: boolean;
  setViewMode: Dispatch<SetStateAction<"grid" | "list">>;
  onRefresh: () => void;
  viewMode: "grid" | "list";
}

/** Đường dẫn, tiêu đề và nút đổi kiểu xem. */
export const DocumentsHeader = ({
  isFetching,
  setViewMode,
  onRefresh,
  viewMode,
}: DocumentsHeaderProps) => {
  const { t } = useTranslation();

  return (
    <div style={{ marginBottom: 20 }}>
      <Breadcrumb
        items={[
          {
            title: (
              <Space size={4}>
                <HomeOutlined />
                <span>Trang chủ</span>
              </Space>
            ),
          },
          {
            title: (
              <Space size={4}>
                <CloudOutlined style={{ color: "#2563eb" }} />
                <span>Dropbox</span>
              </Space>
            ),
          },
          {
            title: t("documents.dropbox.title"),
          },
        ]}
        style={{ marginBottom: 12 }}
      />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <Space align="center" size={10}>
            <Title level={2} style={{ margin: 0, fontWeight: 700, color: "#0f172a" }}>
              {t("documents.dropbox.title")}
            </Title>
            <Tag
              color="blue"
              style={{
                borderRadius: 6,
                fontWeight: 600,
                fontSize: 12,
                padding: "2px 8px",
              }}
            >
              {t("documents.dropbox.brand")}
            </Tag>
          </Space>
          <Text type="secondary" style={{ fontSize: 14, display: "block", marginTop: 4 }}>
            {t("documents.dropbox.subtitle")}
          </Text>
        </div>

        {/* Công cụ xem: Grid / List view */}
        <Space size={10}>
          <Segmented
            value={viewMode}
            onChange={(val) => setViewMode(val as "grid" | "list")}
            options={[
              {
                value: "grid",
                icon: <AppstoreOutlined />,
                label: t("documents.dropbox.gridView"),
              },
              {
                value: "list",
                icon: <UnorderedListOutlined />,
                label: t("documents.dropbox.listView"),
              },
            ]}
            style={{
              borderRadius: 8,
              padding: 3,
              background: "#f1f5f9",
            }}
          />

          <Button
            icon={<ReloadOutlined spin={isFetching} />}
            onClick={onRefresh}
            aria-label={t("actions.refresh")}
            disabled={isFetching}
            style={{ borderRadius: 8 }}
          />
        </Space>
      </div>
    </div>
  );
};

/**
 * ResourceDetailView — Component hiển thị chi tiết bản ghi theo bố cục ngang (hình chữ nhật).
 *
 * Phục vụ popup xem chi tiết (View modal) trong các màn CRUD:
 * - Thay vì chỉ render form disabled với 1 cột dọc hẹp (~520px) thiếu nhiều thông tin server trả về,
 *   component này tổ chức toàn bộ dữ liệu trả về thành lưới 2 cột (Ant Design Descriptions).
 * - Cách định dạng từng loại dữ liệu nằm ở `resourceDetailItems`.
 */

import { Descriptions, Space, Typography } from "antd";
import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";

import {
  buildDetailItems,
  createLabelResolver,
  emptyDetailValue,
  type DetailItem,
} from "@/components/crud/resourceDetailItems";
import type { ResourceFormDefinition } from "@/types/crud/resourceForm.types";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

export interface ResourceDetailViewProps {
  definition?: ResourceFormDefinition;
  record: Record<string, unknown>;
  resource: string;
}

const SECTION_STYLE: CSSProperties = {
  background: "#fafafa",
  padding: "12px 16px",
  borderRadius: 8,
  border: "1px solid #f0f0f0",
};

const DetailGrid = ({
  items,
  style,
}: {
  items: readonly DetailItem[];
  style?: CSSProperties;
}) => (
  <Descriptions
    bordered
    className="resource-detail-view"
    column={{ xs: 1, sm: 1, md: 2, lg: 2, xl: 2 }}
    size="middle"
    style={style}
  >
    {items.map((item) => (
      <Descriptions.Item key={item.key} label={item.label} span={item.span}>
        {item.value}
      </Descriptions.Item>
    ))}
  </Descriptions>
);

export const ResourceDetailView = ({
  definition,
  record,
  resource,
}: ResourceDetailViewProps) => {
  const { i18n, t } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  const getLabel = createLabelResolver(i18n, t, resource);
  const items = buildDetailItems({ getLabel, i18n, locale, record, resource, t }, definition);
  const sections = definition?.sections ?? [];

  if (sections.length === 0) {
    return <DetailGrid items={items} style={{ marginTop: 8 }} />;
  }

  const itemsByKey = new Map(items.map((item) => [item.key, item]));
  const sectionKeys = new Set(
    sections.flatMap((section) => section.fields.map((field) => field.name)),
  );
  const remainingItems = items.filter((item) => !sectionKeys.has(item.key));

  return (
    <Space direction="vertical" size="middle" style={{ width: "100%", marginTop: 8 }}>
      {sections
        .filter((section) => section.fields.length > 0)
        .map((section) => (
          <div key={section.key} style={SECTION_STYLE}>
            <div style={{ marginBottom: 12 }}>
              <Typography.Title level={5} style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>
                {t(section.titleKey, { defaultValue: section.key })}
              </Typography.Title>
              {section.descriptionKey && (
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {t(section.descriptionKey, { defaultValue: "" })}
                </Typography.Text>
              )}
            </div>
            <DetailGrid
              items={section.fields.map(
                (field) =>
                  itemsByKey.get(field.name) ?? {
                    key: field.name,
                    label: getLabel(field.name),
                    span: field.span ?? 1,
                    value: emptyDetailValue,
                  },
              )}
            />
          </div>
        ))}

      {remainingItems.length > 0 ? (
        <div key="systemAuditSection" style={SECTION_STYLE}>
          <Typography.Title level={5} style={{ margin: "0 0 12px 0", fontSize: 14, fontWeight: 600 }}>
            {t("sections.systemAudit", { defaultValue: "Thông tin hệ thống & Khác" })}
          </Typography.Title>
          <DetailGrid items={remainingItems} />
        </div>
      ) : null}
    </Space>
  );
};

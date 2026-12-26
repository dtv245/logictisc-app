/**
 * Chi tiết bản ghi trong ngăn xem nhanh: một cột nhãn/giá trị, chia theo các nhóm của form.
 * Cách định dạng từng loại dữ liệu nằm ở `resourceDetailItems`.
 */

import { Descriptions, Flex } from "antd";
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
  statusLabelOf?: (status: string) => string;
}

const DetailList = ({ items, title }: { items: readonly DetailItem[]; title?: string }) => (
  <Descriptions
    className="resource-detail-view"
    column={1}
    items={items.map(({ key, label, value }) => ({ key, label, children: value }))}
    size="small"
    title={title}
  />
);

export const ResourceDetailView = ({
  definition,
  record,
  resource,
  statusLabelOf,
}: ResourceDetailViewProps) => {
  const { i18n, t } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  const getLabel = createLabelResolver(i18n, t, resource);
  const items = buildDetailItems({ getLabel, i18n, locale, record, resource, statusLabelOf, t }, definition);
  const sections = definition?.sections ?? [];

  if (sections.length === 0) {
    return <DetailList items={items} />;
  }

  const itemsByKey = new Map(items.map((item) => [item.key, item]));
  const sectionKeys = new Set(
    sections.flatMap((section) => section.fields.map((field) => field.name)),
  );
  const remainingItems = items.filter((item) => !sectionKeys.has(item.key));

  return (
    <Flex gap={24} vertical>
      {sections
        .filter((section) => section.fields.length > 0)
        .map((section) => (
          <DetailList
            items={section.fields.map(
              (field) =>
                itemsByKey.get(field.name) ?? {
                  key: field.name,
                  label: getLabel(field.name),
                  value: emptyDetailValue,
                },
            )}
            key={section.key}
            title={t(section.titleKey, { defaultValue: section.key })}
          />
        ))}

      {remainingItems.length > 0 ? (
        <DetailList
          items={remainingItems}
          title={t("sections.systemAudit", { defaultValue: "Thông tin hệ thống & Khác" })}
        />
      ) : null}
    </Flex>
  );
};

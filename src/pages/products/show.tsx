/**
 * Hiển thị chi tiết product bằng Refine useShow.
 */

import { Show, TextField } from "@refinedev/antd";
import { useShow } from "@refinedev/core";
import { Descriptions } from "antd";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { PageHeader } from "@/components/ui/PageHeader";
import { StatusTag } from "@/components/ui/StatusTag";
import { routes } from "@/constants/routes";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { formatMoney } from "@/utils/formatters/money";
import type { ApiError } from "@/types/api.types";
import type { Product } from "@/types/products/products.types";

export const ProductShow = () => {
  const { i18n, t } = useTranslation();
  const navigate = useNavigate();
  // useShow quản lý query lifecycle và record ID lấy từ route hiện tại.
  const { queryResult } = useShow<Product, ApiError>({
    resource: "products",
  });
  const record = queryResult.data?.data;

  return (
    <div className="resource-list-page">
      <PageHeader onBack={() => navigate(routes.resources.products.list)} title={record?.name ?? t("resources.products")} />
      <Show breadcrumb={false} goBack={null} isLoading={queryResult.isLoading} title={null}>
        <Descriptions bordered column={{ xs: 1, sm: 2, md: 2, lg: 2 }}>
          <Descriptions.Item label={t("crud.identifier")}>
            <TextField value={record?.id} />
          </Descriptions.Item>
          <Descriptions.Item label={t("products.fields.name")}>
            <TextField value={record?.name} />
          </Descriptions.Item>
          <Descriptions.Item label={t("products.fields.sku")}>
            <TextField value={record?.sku} />
          </Descriptions.Item>
          <Descriptions.Item label={t("products.fields.description")} span={2}>
            <TextField value={record?.description ?? t("crud.emptyValue")} />
          </Descriptions.Item>
          <Descriptions.Item label={t("products.fields.price")}>
            {record?.price === undefined || record?.price === null
              ? t("crud.emptyValue")
              : formatMoney(record.price, {
                  locale: toIntlLocale(i18n.language),
                  currency: "VND",
                })}
          </Descriptions.Item>
          <Descriptions.Item label={t("products.fields.stockQuantity")}>
            <TextField value={record?.stockQuantity} />
          </Descriptions.Item>
          <Descriptions.Item label={t("products.columns.active")}>
            <StatusTag
              label={record?.active ? t("products.status.active") : t("products.status.inactive")}
              tone={record?.active ? "success" : "neutral"}
            />
          </Descriptions.Item>
        </Descriptions>
      </Show>
    </div>
  );
};

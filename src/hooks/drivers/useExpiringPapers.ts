/** Giấy tờ của tài xế sắp hết hạn: một trang của bảng, số giấy của từng mốc ngày và tệp Excel. */
import { useNotification } from "@refinedev/core";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { DriverExpiringItemView, DriverExpiringType } from "@/types/drivers/driver-profile.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { downloadXlsx } from "@/utils/export/xlsx";

export const EXPIRY_WINDOWS = [30, 7, 90] as const;
export type ExpiryWindow = (typeof EXPIRY_WINDOWS)[number];

const EXPORT_PAGE_SIZE = 100;

interface ExpiringPapersFilter {
  days: ExpiryWindow;
  type?: DriverExpiringType;
}

/** Một bằng lái có thể có hai dòng (bằng lái và giấy y tế của bằng lái) cùng `itemId`. */
export interface ExpiringPaper extends DriverExpiringItemView {
  id: string;
}

export const useExpiringPapers = ({ days, page, pageSize, type }: ExpiringPapersFilter & { page: number; pageSize: number }) => {
  const { tenant } = useCurrentTenant();
  const tenantKey = tenant?.tenantKey ?? "tenant";
  const list = useQuery({
    keepPreviousData: true,
    queryFn: ({ signal }) => driverProfileApi.listExpiring({ days, page, pageSize, type }, signal),
    queryKey: ["drivers", "expiring", tenantKey, days, type, page, pageSize],
    retry: false,
  });
  const counts = useQuery({
    queryFn: async ({ signal }) => {
      const pages = await Promise.all(
        EXPIRY_WINDOWS.map((window) => driverProfileApi.listExpiring({ days: window, page: 1, pageSize: 1, type }, signal)),
      );
      return Object.fromEntries(pages.map(({ totalItems }, index) => [String(EXPIRY_WINDOWS[index]), totalItems]));
    },
    queryKey: ["drivers", "expiring-counts", tenantKey, type],
    retry: false,
  });

  return {
    counts: counts.data,
    error: list.error,
    isFetching: list.isFetching,
    isLoading: list.isLoading,
    refetch: () => void Promise.all([list.refetch(), counts.refetch()]),
    rows: (list.data?.items ?? []).map((item): ExpiringPaper => ({ ...item, id: `${item.itemId}-${item.type}` })),
    total: list.data?.totalItems ?? 0,
  };
};

export const useExpiringPapersExport = () => {
  const { i18n, t } = useTranslation();
  const { open } = useNotification();
  const [isExporting, setIsExporting] = useState(false);

  const exportPapers = async (filter: ExpiringPapersFilter) => {
    setIsExporting(true);
    try {
      const items: DriverExpiringItemView[] = [];
      for (let page = 1; ; page += 1) {
        const result = await driverProfileApi.listExpiring({ ...filter, page, pageSize: EXPORT_PAGE_SIZE });
        items.push(...result.items);
        if (result.items.length === 0 || items.length >= result.totalItems) break;
      }
      const locale = toIntlLocale(i18n.language);
      downloadXlsx(`giay-to-den-han_${filter.days}-ngay.xlsx`, [{
        name: t("expiringPapers.title"),
        rows: [
          [t("expiringPapers.driver"), t("expiringPapers.columns.paper"), t("expiringPapers.columns.expiry"), t("expiringPapers.daysLeft")],
          ...items.map(({ daysUntilExpiry, driverName, expiryDate, type }) =>
            [driverName, t(`drivers.paper.${type}`), formatDateOnly(expiryDate, { locale }), daysUntilExpiry]),
        ],
      }]);
    } catch (error) {
      open?.({ message: apiErrorText(error, t, t("expiringPapers.exportFailed")), type: "error" });
    } finally {
      setIsExporting(false);
    }
  };

  return { exportPapers, isExporting };
};

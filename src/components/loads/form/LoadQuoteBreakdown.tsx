/**
 * Tình trạng và cách tính báo giá tạm tính do backend trả về (POST /api/rating/quote).
 * Chỉ hiển thị — không cộng trừ tiền ở frontend; tổng là `subtotal` của backend.
 */
import { Alert, Button, Collapse, Descriptions, Flex, Table, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { quoteErrorMessage } from "@/components/loads/form/loadQuoteMessages";
import type { LoadQuoteMissingInput, LoadQuoteStatus } from "@/hooks/loads/useLoadQuote";
import type { ApiHttpError } from "@/lib/httpError";
import type { LoadQuote, LoadQuoteLine } from "@/types/loads/loadQuote.types";
import { formatDateOnly, formatDateTime } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { formatMoney } from "@/utils/formatters/money";

export interface LoadQuoteBreakdownProps {
  status: LoadQuoteStatus;
  quote: LoadQuote | null;
  previousQuote: LoadQuote | null;
  missing: LoadQuoteMissingInput[];
  error: ApiHttpError | null;
  onRetry: () => void;
  /** L-07: khi người tạo đơn không có quyền sửa giá tay, giải thích bản nháp vẫn giữ trên trình duyệt này. */
  showDraftHint?: boolean;
}

export function LoadQuoteBreakdown({
  status,
  quote,
  previousQuote,
  missing,
  error,
  onRetry,
  showDraftHint = false,
}: LoadQuoteBreakdownProps) {
  const { i18n, t } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  const money = (value: number | string, currency: string) => formatMoney(value, { locale, currency });
  const lineLabel = ({ componentType, description }: LoadQuoteLine): string => {
    if (componentType === "LINEHAUL") return t("loadForm.quote.linehaul");
    if (componentType === "FSC") return t("loadForm.quote.fuel");
    if (componentType === "ACCESSORIAL") return t("loadForm.quote.accessorial", { name: description });
    return description;
  };

  if (status === "incomplete") {
    return (
      <Typography.Text data-testid="load-quote-incomplete" type="secondary">
        {t("loadForm.quote.incomplete", { parts: missing.map((item) => t(`loadForm.quote.missing.${item}`)).join(", ") })}
      </Typography.Text>
    );
  }
  if (status === "error" && error) {
    return (
      <Alert
        action={<Button onClick={onRetry} size="small">{t("actions.retry")}</Button>}
        data-testid="load-quote-error"
        description={
          <Flex gap={4} vertical>
            <span>{quoteErrorMessage(error, t)}</span>
            {showDraftHint ? (
              <Typography.Text data-testid="load-quote-draft-hint" type="secondary">
                {t("loadForm.quote.draftKeptHint")}
              </Typography.Text>
            ) : null}
          </Flex>
        }
        message={t("loadForm.quote.failed")}
        showIcon
        type="warning"
      />
    );
  }

  const shown = quote ?? previousQuote;
  if (!shown) {
    return <Alert data-testid="load-quote-pending" message={t("loadForm.quote.pending")} showIcon type="info" />;
  }

  return (
    <Flex data-testid="load-quote-breakdown" gap={8} vertical>
      {status === "stale" ? <Alert message={t("loadForm.quote.stale")} showIcon type="info" /> : null}
      {status === "expired" ? (
        <Alert
          action={<Button onClick={onRetry} size="small">{t("loadForm.quote.recalculate")}</Button>}
          message={t("loadForm.quote.expired")}
          showIcon
          type="warning"
        />
      ) : null}
      <Collapse
        className="form-more"
        ghost
        items={[
          {
            key: "quote",
            forceRender: true,
            label: (
              <Typography.Text type="secondary">
                {t("loadForm.quote.title", { version: shown.ruleVersion })}
              </Typography.Text>
            ),
            children: (
              <Flex gap={12} style={status === "stale" ? { opacity: 0.45 } : undefined} vertical>
                <Table<LoadQuoteLine>
                  columns={[
                    { title: t("loadForm.quote.item"), key: "label", render: (_value, line) => lineLabel(line) },
                    { title: t("loadForm.quote.amount"), key: "amount", align: "right", render: (_value, line) => money(line.amount, line.currency) },
                  ]}
                  dataSource={shown.lines}
                  pagination={false}
                  rowKey={(line) => `${line.componentType}-${line.sourceId ?? line.description}`}
                  size="small"
                  summary={() => (
                    <Table.Summary.Row>
                      <Table.Summary.Cell index={0}><strong>{t("loadForm.quote.total")}</strong></Table.Summary.Cell>
                      <Table.Summary.Cell align="right" index={1}>
                        <strong data-testid="load-quote-total">{money(shown.subtotal, shown.currency)}</strong>
                      </Table.Summary.Cell>
                    </Table.Summary.Row>
                  )}
                />
                <Descriptions
                  column={{ xs: 1, md: 2 }}
                  items={[
                    { key: "method", label: t("loadForm.quote.method"), children: t(shown.method === "PER_MILE" ? "loadForm.quote.perDistance" : "loadForm.quote.flat") },
                    { key: "date", label: t("loadForm.quote.pricingDate"), children: formatDateOnly(shown.pricingDate, { locale }) },
                    { key: "at", label: t("loadForm.quote.calculatedAt"), children: formatDateTime(shown.calculatedAt, { locale }) },
                    { key: "tax", label: t("loadForm.quote.tax"), children: t("loadForm.quote.taxLater") },
                  ]}
                  size="small"
                />
              </Flex>
            ),
          },
        ]}
      />
    </Flex>
  );
}

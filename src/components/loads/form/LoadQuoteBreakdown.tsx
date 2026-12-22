/**
 * Bảng chi tiết báo giá tạm tính do backend trả về (POST /api/rating/quote).
 * Chỉ hiển thị — không cộng trừ tiền ở frontend; tổng là `subtotal` của backend.
 */
import { Alert, Button, Descriptions, Space, Table, Tag, Typography } from "antd";
import { useTranslation } from "react-i18next";

import type { LoadQuoteMissingInput, LoadQuoteStatus } from "@/hooks/loads/useLoadQuote";
import type { ApiHttpError } from "@/lib/httpError";
import { quoteErrorMessage } from "@/components/loads/form/loadQuoteMessages";
import type { LoadQuote, LoadQuoteLine } from "@/types/loads/loadQuote.types";
import { formatMoney } from "@/utils/formatters/money";
import { formatDateOnly, formatDateTime } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

export interface LoadQuoteBreakdownProps {
  status: LoadQuoteStatus;
  quote: LoadQuote | null;
  previousQuote: LoadQuote | null;
  missing: LoadQuoteMissingInput[];
  error: ApiHttpError | null;
  onRetry: () => void;
}

const MISSING_LABEL: Record<LoadQuoteMissingInput, string> = {
  customer: "khách hàng",
  pickupDate: "ngày lấy hàng",
  route: "tọa độ điểm lấy và điểm giao",
};

const lineLabel = (line: LoadQuoteLine): string => {
  if (line.componentType === "LINEHAUL") return "Cước vận chuyển theo bảng giá";
  if (line.componentType === "FSC") return "Phụ phí nhiên liệu";
  if (line.componentType === "ACCESSORIAL") return `Phụ phí: ${line.description}`;
  return line.description;
};

export function LoadQuoteBreakdown({ status, quote, previousQuote, missing, error, onRetry }: LoadQuoteBreakdownProps) {
  const { i18n } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  const money = (value: number | string, currency: string) => formatMoney(value, { locale, currency });

  if (status === "incomplete") {
    return (
      <Typography.Text type="secondary" data-testid="load-quote-incomplete">
        Nhập {missing.map((item) => MISSING_LABEL[item]).join(", ")} để hệ thống tự báo giá.
      </Typography.Text>
    );
  }
  if (status === "error" && error) {
    return (
      <Alert
        type="warning"
        showIcon
        data-testid="load-quote-error"
        message="Chưa báo giá được"
        description={quoteErrorMessage(error)}
        action={<Button size="small" onClick={onRetry}>Thử lại</Button>}
      />
    );
  }

  const shown = quote ?? previousQuote;
  if (!shown) {
    return <Alert type="info" showIcon data-testid="load-quote-pending" message="Đang tính cước theo bảng giá…" />;
  }

  return (
    <Space direction="vertical" style={{ width: "100%" }} data-testid="load-quote-breakdown">
      {status === "stale" && (
        <Alert type="info" showIcon message="Thông tin đã thay đổi — báo giá cũ hết hiệu lực, đang tính lại…" />
      )}
      {status === "expired" && (
        <Alert
          type="warning"
          showIcon
          message="Báo giá đã hết hạn"
          action={<Button size="small" onClick={onRetry}>Tính lại cước</Button>}
        />
      )}
      <Table<LoadQuoteLine>
        size="small"
        pagination={false}
        rowKey={(line, index) => `${line.componentType}-${line.sourceId ?? index}`}
        style={status === "stale" ? { opacity: 0.45 } : undefined}
        dataSource={shown.lines}
        columns={[
          { title: "Khoản mục", key: "label", render: (_value, line) => lineLabel(line) },
          {
            title: "Số tiền",
            key: "amount",
            align: "right",
            render: (_value, line) => money(line.amount, line.currency),
          },
        ]}
        summary={() => (
          <>
            <Table.Summary.Row>
              <Table.Summary.Cell index={0}>Thuế</Table.Summary.Cell>
              <Table.Summary.Cell index={1} align="right">
                <Typography.Text type="secondary">Kế toán xác định khi lập hóa đơn</Typography.Text>
              </Table.Summary.Cell>
            </Table.Summary.Row>
            <Table.Summary.Row>
              <Table.Summary.Cell index={0}>
                <strong>Tổng cước tạm tính (chưa gồm thuế)</strong>
              </Table.Summary.Cell>
              <Table.Summary.Cell index={1} align="right">
                <strong data-testid="load-quote-total">{money(shown.subtotal, shown.currency)}</strong>
              </Table.Summary.Cell>
            </Table.Summary.Row>
          </>
        )}
      />
      <Descriptions size="small" column={{ xs: 1, md: 2 }}>
        <Descriptions.Item label="Loại giá">
          <Tag color="blue">Tạm tính — chưa xác nhận</Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Tiền tệ">{shown.currency}</Descriptions.Item>
        <Descriptions.Item label="Bảng giá">
          {shown.method === "PER_MILE" ? "Theo quãng đường" : "Trọn gói"} · phiên bản {shown.ruleVersion}
        </Descriptions.Item>
        <Descriptions.Item label="Ngày áp giá">{formatDateOnly(shown.pricingDate, { locale })}</Descriptions.Item>
        <Descriptions.Item label="Thời điểm báo giá">{formatDateTime(shown.calculatedAt, { locale })}</Descriptions.Item>
        <Descriptions.Item label="Nguồn">
          Máy chủ{shown.route ? ` · tuyến đường ${shown.route.provider.toUpperCase()}` : ""}
        </Descriptions.Item>
      </Descriptions>
    </Space>
  );
}

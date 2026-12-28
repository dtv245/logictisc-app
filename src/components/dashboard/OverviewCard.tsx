/** Khung chung của mỗi thẻ trên màn Tổng quan: tự báo đang tải, lỗi kèm nút thử lại, hoặc trống. */
import { Alert, Button, Card, Empty, Skeleton } from "antd";
import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { CardState } from "@/types/dashboard/overview.types";
import { apiErrorText } from "@/utils/http/apiErrorText";

interface OverviewCardProps {
  children: ReactNode;
  /** Có chữ này và `isEmpty` thì thay phần thân bằng câu "chưa có gì". */
  empty?: ReactNode;
  extra?: ReactNode;
  isEmpty?: boolean;
  /** Bảng và bản đồ nằm sát viền thẻ. */
  isFlush?: boolean;
  /** Phần của hàng mà thẻ chiếm trên màn rộng; mặc định một phần ba. */
  size?: "full" | "half" | "third" | "two-thirds";
  state?: CardState;
  title: string;
}

export const OverviewCard = ({
  children,
  empty,
  extra,
  isEmpty = false,
  isFlush = false,
  size = "third",
  state,
  title,
}: OverviewCardProps) => {
  const { t } = useTranslation();
  const titleId = useId();

  const body = () => {
    if (state?.isLoading) return <Skeleton active className="overview-card__state" paragraph={{ rows: 4 }} title={false} />;
    if (state?.error) {
      return (
        <Alert
          action={<Button onClick={state.refetch} size="small">{t("actions.retry")}</Button>}
          className="overview-card__state"
          message={apiErrorText(state.error, t, t("overview.loadError"))}
          showIcon
          type="error"
        />
      );
    }
    return isEmpty ? <Empty className="overview-card__state" description={empty} image={Empty.PRESENTED_IMAGE_SIMPLE} /> : children;
  };

  return (
    <section aria-labelledby={titleId} className={`overview-card overview-card--${size}${isFlush ? " overview-card--flush" : ""}`}>
      <Card
        extra={extra}
        styles={isFlush ? { body: { padding: 0 } } : undefined}
        title={<h3 className="overview-card__title" id={titleId}>{title}</h3>}
      >
        {body()}
      </Card>
    </section>
  );
};

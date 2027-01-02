/**
 * Tên trang, tab và nút của một trang. Trong khung app thì nằm trên thanh đầu trang,
 * ngoài khung thì vẽ tại chỗ, nên kiểm thử một trang không phải dựng cả khung.
 *
 * Tiêu đề luôn ở cấp 2, và là tên của vùng nội dung với trình đọc màn hình.
 */
import { Breadcrumb, Button, Flex, Tooltip, Typography } from "antd";
import { ArrowLeft } from "lucide-react";
import { useContext, useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { PageBarContext } from "@/components/ui/PageBarContext";
import { StatusTag } from "@/components/ui/StatusTag";
import { formatTimeOnly } from "@/utils/formatters/dateTime";

export interface PageHeaderProps {
  /** Đường dẫn của trang con, cấp cuối là trang đang xem. Chỉ hiện khi có nút quay lại và thanh đủ rộng. */
  breadcrumb?: readonly ReactNode[];
  /** Câu giải thích, nằm trong nội dung trang. */
  description?: ReactNode;
  /** Các nút phụ. */
  extra?: ReactNode;
  id?: string;
  /** Trang chi tiết có mũi tên quay lại trước tên trang. */
  onBack?: () => void;
  /** Nút chính, luôn nằm trên thanh kể cả màn hẹp. */
  primary?: ReactNode;
  /** Một câu tóm tắt cùng hàng với tên trang. */
  summary?: ReactNode;
  /** Tab của trang, xem `PageTabs`. */
  tabs?: ReactNode;
  /** Nhãn trạng thái cạnh tên trang. */
  tag?: ReactNode;
  title: ReactNode;
  /** Lần cuối app tải số liệu, cho trang có số liệu tự làm mới. */
  updatedAt?: number;
}

const UpdatedTag = ({ at }: { at: number }) => {
  const { i18n, t } = useTranslation();
  const time = formatTimeOnly(new Date(at), { locale: i18n.language });
  return (
    <Tooltip title={t("common.updatedAtHint")}>
      <span className="page-heading__updated">
        <StatusTag label={t("common.updatedAt", { time })} tone="suggestion" />
      </span>
    </Tooltip>
  );
};

export function PageHeader({
  breadcrumb = [],
  description,
  extra,
  id,
  onBack,
  primary,
  summary,
  tabs,
  tag,
  title,
  updatedAt,
}: PageHeaderProps) {
  const { t } = useTranslation();
  const generatedId = useId();
  const titleId = id ?? generatedId;
  const bar = useContext(PageBarContext);
  const setTitleId = bar?.setTitleId;

  useEffect(() => {
    setTitleId?.(titleId);
    return () => setTitleId?.(undefined);
  }, [setTitleId, titleId]);

  const heading = (
    <div className="page-heading__title">
      {onBack ? (
        <Button aria-label={t("common.back")} icon={<ArrowLeft />} onClick={onBack} type="text" />
      ) : null}
      <div className="page-heading__name">
        {onBack && !bar?.narrow && breadcrumb.length > 1 ? (
          <Breadcrumb items={breadcrumb.map((level) => ({ title: level }))} />
        ) : null}
        <Typography.Title id={titleId} level={2}>{title}</Typography.Title>
      </div>
    </div>
  );
  const details = (
    <>
      {tag}
      {summary ? <Typography.Text type="secondary">{summary}</Typography.Text> : null}
    </>
  );
  const updated = updatedAt ? <UpdatedTag at={updatedAt} /> : null;
  const about = description ? <Typography.Paragraph type="secondary">{description}</Typography.Paragraph> : null;

  if (!bar) {
    return (
      <div className="page-heading">
        <Flex align="center" gap="small" justify="space-between" wrap>
          <Flex align="center" gap="small" wrap>{heading}{details}{updated}</Flex>
          <div className="page-heading__extra">{extra}{primary}</div>
        </Flex>
        {tabs}
        {about}
      </div>
    );
  }
  if (!bar.heading || !bar.actions) return null;

  // Màn hẹp: nhãn, câu tóm tắt và nút phụ xuống đầu nội dung.
  const below = bar.narrow && (tag || summary || updated || extra);
  return (
    <>
      {createPortal(<>{heading}{bar.narrow ? null : details}{tabs}{bar.narrow ? null : updated}</>, bar.heading)}
      {createPortal(<div className="page-heading__extra">{bar.narrow ? null : extra}{primary}</div>, bar.actions)}
      {below || about ? (
        <div className="page-heading">
          {below ? (
            <Flex align="center" gap="small" wrap>{details}{updated}{extra}</Flex>
          ) : null}
          {about}
        </div>
      ) : null}
    </>
  );
}

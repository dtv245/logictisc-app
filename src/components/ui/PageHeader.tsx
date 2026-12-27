/**
 * PageHeader
 *
 * Tiêu đề + mô tả + hành động cho một trang, dùng chung cho cả trang Refine lẫn
 * trang tự viết (dashboard, diagnostics).
 *
 * `id` là prop chứ không phải state nội bộ: trang cha cần biết id để đặt
 * `aria-labelledby` lên `<main>`, và đó là thứ khiến tiêu đề trở thành tên của
 * vùng nội dung với trình đọc màn hình. Tự sinh id bên trong thì cha không có
 * cách nào trỏ tới. Khi cha không cần (không có `<main aria-labelledby>`),
 * component tự sinh một id bằng `useId()` để tiêu đề vẫn có id ổn định.
 *
 * Cấp tiêu đề cố định `level={2}`: `<h1>` thuộc về tên ứng dụng trong layout,
 * nên mỗi trang bắt đầu ở `<h2>` để không có hai `<h1>` trên một trang.
 *
 * Trang đã theo khung mới đặt `showTitle`; trang chưa đổi thì tiêu đề vẫn chỉ dành cho
 * trình đọc màn hình như trước, và sẽ bật dần theo từng màn.
 */
import { ArrowLeftOutlined } from "@ant-design/icons";
import { Breadcrumb, Button, Flex, Typography } from "antd";
import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

export interface PageHeaderProps {
  /** Các cấp của đường dẫn (chữ hoặc link), cấp cuối là trang đang xem. Chỉ hiện khi có từ hai cấp. */
  breadcrumb?: readonly ReactNode[];
  description?: ReactNode;
  /** Hành động bên phải tiêu đề, ví dụ nút "Tạo mới". */
  extra?: ReactNode;
  /** Đặt trùng với `aria-labelledby` của `<main>` bao ngoài. */
  id?: string;
  /** Trang chi tiết có mũi tên quay lại trước tên trang. */
  onBack?: () => void;
  /** Hiện đường dẫn và tên trang trên màn hình. */
  showTitle?: boolean;
  /** Một câu tóm tắt cùng hàng với tên trang. */
  summary?: ReactNode;
  /** Nhãn trạng thái cạnh tên trang. */
  tag?: ReactNode;
  title: ReactNode;
}

export function PageHeader({
  breadcrumb = [],
  description,
  extra,
  id,
  onBack,
  showTitle = false,
  summary,
  tag,
  title,
}: PageHeaderProps) {
  const { t } = useTranslation();
  const generatedId = useId();
  const titleId = id ?? generatedId;

  if (showTitle) {
    return (
      <div className="page-heading">
        {breadcrumb.length > 1 ? (
          <Breadcrumb items={breadcrumb.map((level) => ({ title: level }))} />
        ) : null}
        <Flex align="center" gap="small" justify="space-between" wrap>
          <Flex align="center" gap="small" wrap>
            {onBack ? (
              <Button
                aria-label={t("common.back")}
                icon={<ArrowLeftOutlined />}
                onClick={onBack}
                type="text"
              />
            ) : null}
            <Typography.Title id={titleId} level={2}>
              {title}
            </Typography.Title>
            {tag}
            {summary ? <Typography.Text type="secondary">{summary}</Typography.Text> : null}
          </Flex>
          {extra ? <div className="page-heading__extra">{extra}</div> : null}
        </Flex>
        {description ? (
          <Typography.Paragraph type="secondary">{description}</Typography.Paragraph>
        ) : null}
      </div>
    );
  }

  return (
    <Flex
      align="center"
      className={extra ? "page-header" : "page-header page-header--empty"}
      gap="small"
      justify="flex-end"
      wrap
    >
      <div className="page-header__heading">
        <Typography.Title id={titleId} level={2}>
          {title}
        </Typography.Title>
        {description ? (
          <Typography.Paragraph type="secondary">
            {description}
          </Typography.Paragraph>
        ) : null}
      </div>
      {extra}
    </Flex>
  );
}

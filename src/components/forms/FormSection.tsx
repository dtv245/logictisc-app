/** Một nhóm ô nhập trong form, là thẻ có tên và câu giải thích ngắn. `id` để neo từ mục lục. */
import { Card, Typography } from "antd";
import type { ReactNode } from "react";

export interface FormSectionProps {
  children: ReactNode;
  className?: string;
  description?: ReactNode;
  extra?: ReactNode;
  id?: string;
  title: ReactNode;
}

export const FormSection = ({ children, className = "", description, extra, id, title }: FormSectionProps) => (
  <Card
    className={`form-section-card ${className}`}
    extra={extra}
    id={id}
    title={
      <>
        <Typography.Title level={5}>{title}</Typography.Title>
        {description ? <Typography.Text type="secondary">{description}</Typography.Text> : null}
      </>
    }
  >
    {children}
  </Card>
);

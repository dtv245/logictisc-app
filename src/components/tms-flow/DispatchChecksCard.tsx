/** Các điều kiện app đối chiếu được trước khi duyệt; phần còn lại backend kiểm lúc bấm duyệt. */
import { CheckCircleFilled, ClockCircleOutlined, CloseCircleFilled, ExclamationCircleFilled } from "@ant-design/icons";
import { Card, Flex, theme, Typography, type GlobalToken } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import type { DispatchCheck, DispatchCheckState } from "@/utils/tms-flow/dispatchChecks";

const icon = (state: DispatchCheckState, token: GlobalToken): ReactNode => {
  switch (state) {
    case "pass":
      return <CheckCircleFilled style={{ color: token.colorSuccess }} />;
    case "warning":
      return <ExclamationCircleFilled style={{ color: token.colorWarning }} />;
    case "blocked":
      return <CloseCircleFilled style={{ color: token.colorError }} />;
    case "later":
      return <ClockCircleOutlined style={{ color: token.colorTextTertiary }} />;
  }
};

export function DispatchChecksCard({ checks }: { checks: DispatchCheck[] }) {
  const { i18n, t } = useTranslation();
  const { token } = theme.useToken();
  const format = useLoadFormat();
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.checks.${key}`, values);
  const count = (state: DispatchCheckState) => checks.filter((check) => check.state === state).length;
  const blocked = count("blocked");
  const warnings = count("warning");

  const detail = ({ detail: key, values = {} }: DispatchCheck) =>
    text(`details.${key}`, {
      ...values,
      capacity: values.capacity === undefined ? "" : format.number(values.capacity),
      date: values.date ? formatDateOnly(values.date, { locale: toIntlLocale(i18n.language) }) : "",
      hours: values.hours === undefined ? "" : format.number(values.hours, 1),
      time: values.time ? format.dayTime(values.time) : "",
      weight: values.weight === undefined ? "" : format.number(values.weight),
    });

  return (
    <Card
      data-testid="dispatch-checks"
      extra={
        <StatusTag
          label={[
            text("summary.pass", { count: count("pass") }),
            warnings > 0 && text("summary.warning", { count: warnings }),
            blocked > 0 && text("summary.blocked", { count: blocked }),
          ].filter(Boolean).join(", ")}
          tone={blocked > 0 ? "error" : warnings > 0 ? "warning" : "success"}
        />
      }
      title={text("title", { count: checks.length })}
    >
      <ol className="plain-list dispatch-checks">
        {checks.map((check, index) => (
          <li key={check.name}>
            <Flex align="flex-start" gap={12}>
              <span aria-label={text(`states.${check.state}`)} role="img">{icon(check.state, token)}</span>
              <div className="two-line-cell">
                <div>{index + 1}. {text(`names.${check.name}`)}</div>
                <Typography.Text
                  className="two-line-cell__sub"
                  type={check.state === "blocked" ? "danger" : check.state === "warning" ? "warning" : "secondary"}
                >
                  {detail(check)}
                </Typography.Text>
              </div>
            </Flex>
          </li>
        ))}
      </ol>
    </Card>
  );
}

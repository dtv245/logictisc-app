/** Các điều kiện app đối chiếu được trước khi duyệt; phần còn lại backend kiểm lúc bấm duyệt. */
import { Typography } from "antd";
import { CircleAlert, CircleCheck, CircleX, Clock } from "lucide-react";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import type { DispatchCheck, DispatchCheckState } from "@/utils/tms-flow/dispatchChecks";

const ICONS = {
  blocked: <CircleX />,
  later: <Clock />,
  pass: <CircleCheck />,
  warning: <CircleAlert />,
} as const satisfies Record<DispatchCheckState, unknown>;

/** Điều phải xem đứng trước, vì cột hẹp nên phần cuối danh sách thường phải cuộn. */
const ORDER: Record<DispatchCheckState, number> = { blocked: 0, warning: 1, pass: 2, later: 3 };

export function DispatchChecksCard({ checks }: { checks: DispatchCheck[] }) {
  const { i18n, t } = useTranslation();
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
    <section className="panel-card" data-testid="dispatch-checks">
      <div className="panel-card__head">
        <strong>{text("title", { count: checks.length })}</strong>
        <StatusTag
          label={[
            text("summary.pass", { count: count("pass") }),
            warnings > 0 && text("summary.warning", { count: warnings }),
            blocked > 0 && text("summary.blocked", { count: blocked }),
          ].filter(Boolean).join(", ")}
          tone={blocked > 0 ? "error" : warnings > 0 ? "warning" : "success"}
        />
      </div>
      <ul className="plain-list panel-checks">
        {[...checks].sort((left, right) => ORDER[left.state] - ORDER[right.state]).map((check) => (
          <li className={`panel-checks__item panel-checks__item--${check.state}`} key={check.name}>
            <span aria-label={text(`states.${check.state}`)} role="img">{ICONS[check.state]}</span>
            <span>
              {text(`names.${check.name}`)}
              <Typography.Text
                type={check.state === "blocked" ? "danger" : check.state === "warning" ? "warning" : "secondary"}
              >
                {detail(check)}
              </Typography.Text>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

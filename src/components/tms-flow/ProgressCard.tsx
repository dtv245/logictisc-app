/** Thẻ tiến trình ở đáy bản đồ: tên chuyến hoặc đơn, giờ đến dự kiến và từng điểm dừng. */
import { Check } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

import { StatusTag, type StatusTagProps } from "@/components/ui/StatusTag";

export interface ProgressStep {
  detail?: string;
  isLate?: boolean;
  key: string;
  name: string;
  state: "done" | "current" | "next";
}

interface ProgressCardProps {
  /** Giờ đến điểm cuối, kèm nhãn đứng trước. */
  eta?: { label: string; time: string };
  /** Câu nói thêm dưới các điểm, ví dụ khi tuyến chỉ nối thẳng. */
  note?: ReactNode;
  steps: readonly ProgressStep[];
  subtitle?: string;
  tag?: StatusTagProps;
  title: string;
}

export const ProgressCard = ({ eta, note, steps, subtitle, tag, title }: ProgressCardProps) => {
  const listRef = useRef<HTMLOListElement>(null);
  const current = steps.find(({ state }) => state === "current")?.key;

  // Chuyến nhiều điểm thì cuộn sẵn tới điểm đang làm.
  useEffect(() => {
    const list = listRef.current;
    const step = list?.querySelector<HTMLElement>(".progress-step--current");
    if (list && step) list.scrollLeft = step.offsetLeft - list.offsetLeft;
  }, [current, steps.length]);

  return (
    <section aria-label={title} className="progress-card" data-testid="dispatch-progress">
      <header className="progress-card__header">
        <strong>{title}</strong>
        {subtitle ? <span className="progress-card__subtitle">{subtitle}</span> : null}
        {eta ? (
          <span className="progress-card__eta">
            {eta.label} <strong>{eta.time}</strong>
          </span>
        ) : null}
        {tag ? <StatusTag {...tag} /> : null}
      </header>
      <ol className="progress-card__steps" ref={listRef}>
        {steps.map(({ detail, isLate, key, name, state }) => (
          <li
            aria-current={state === "current" ? "step" : undefined}
            className={`progress-step progress-step--${state}${isLate ? " progress-step--late" : ""}`}
            key={key}
          >
            <span aria-hidden="true" className="progress-step__dot">{state === "done" ? <Check /> : null}</span>
            <span className="progress-step__name">{name}</span>
            {detail ? <span className="progress-step__detail">{detail}</span> : null}
          </li>
        ))}
      </ol>
      {note ? <p className="progress-card__note">{note}</p> : null}
    </section>
  );
};

/** Dặn thêm cho AI rồi cho app chấm điểm xe cho đơn đang chọn. */
import { Button, Input, Tooltip } from "antd";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { DispatchOrder } from "@/hooks/tms-flow/useDispatchOrders";

const INSTRUCTIONS_MAX = 2000;

interface DispatchRunFormProps {
  canRun: boolean;
  isAiOff: boolean;
  isRunning: boolean;
  onRun: (instructions: string) => void;
  order?: DispatchOrder;
}

export const DispatchRunForm = ({ canRun, isAiOff, isRunning, onRun, order }: DispatchRunFormProps) => {
  const { t } = useTranslation();
  const [instructions, setInstructions] = useState("");
  const text = (key: string) => t(`dispatchBoard.${key}`);
  const blocked = isAiOff ? text("run.off") : canRun ? undefined : text("run.forbidden");
  const hasSuggestion = Boolean(order?.suggestions.length);

  return (
    <section className="panel-card">
      <label className="panel-card__label" htmlFor="dispatch-instructions">
        <Sparkles aria-hidden="true" /> {text("instructions.label")}
      </label>
      <Input.TextArea
        autoSize={{ minRows: 2, maxRows: 5 }}
        disabled={Boolean(blocked)}
        id="dispatch-instructions"
        maxLength={INSTRUCTIONS_MAX}
        onChange={(event) => setInstructions(event.target.value)}
        placeholder={text("instructions.placeholder")}
        value={instructions}
      />
      <Tooltip title={blocked}>
        <Button
          block
          data-testid="dispatch-run"
          disabled={Boolean(blocked) || !order || order.isLocked}
          loading={isRunning}
          onClick={() => onRun(instructions.trim())}
          type={order && !hasSuggestion ? "primary" : "default"}
        >
          {text(hasSuggestion ? "run.again" : "run.first")}
        </Button>
      </Tooltip>
    </section>
  );
};

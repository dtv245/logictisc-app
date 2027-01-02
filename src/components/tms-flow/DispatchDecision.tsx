/** Chân cột phải của Hàng chờ và Chờ duyệt: đọc cảnh báo, duyệt hoặc không dùng đề xuất đang chọn. */
import { Alert, Button, Checkbox, Typography } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { useDispatchSuggestion } from "@/hooks/tms-flow/useDispatchSuggestion";
import type { Load } from "@/types/loads/load.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import { isTruckBlocked } from "@/utils/tms-flow/dispatchChecks";

interface DispatchDecisionProps {
  canApprove: boolean;
  dispatch: ReturnType<typeof useDispatchSuggestion>;
  load: Load;
  onApprove: () => void;
  onReject: () => void;
  selected: TmsAiSuggestion;
}

export const DispatchDecision = ({ canApprove, dispatch, load, onApprove, onReject, selected }: DispatchDecisionProps) => {
  const { t } = useTranslation();
  // Đọc cảnh báo của xe nào thì chỉ tính cho xe đó.
  const [readFor, setReadFor] = useState<string>();
  const { actions, checks, truckOf } = dispatch;
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.trucks.${key}`, values);

  if (!canApprove) return <Typography.Text type="secondary">{text("approveForbidden")}</Typography.Text>;

  const warnings = checks.filter(({ state }) => state === "warning").length;
  const isBlocked = isTruckBlocked(load, truckOf(selected.truckId));
  // Không duyệt một đề xuất mà người bấm không đọc được là xe nào, tài xế nào.
  const isIncomplete = !(selected.truckNumber && selected.driverName);
  const isUnread = warnings > 0 && readFor !== selected.decisionId;

  return (
    <>
      {isIncomplete ? <Alert message={text("incomplete")} showIcon type="warning" /> : null}
      {warnings > 0 && !isBlocked ? (
        <Checkbox
          checked={!isUnread}
          data-testid="dispatch-read-warnings"
          onChange={(event) => setReadFor(event.target.checked ? selected.decisionId : undefined)}
        >
          {text("acknowledge", { count: warnings })}
        </Checkbox>
      ) : null}
      <Button
        block
        data-testid="suggestion-approve"
        disabled={isBlocked || isIncomplete || isUnread}
        loading={actions.pending}
        onClick={onApprove}
        size="large"
        type="primary"
      >
        {text("approve")}
      </Button>
      <Button block data-testid="suggestion-reject" disabled={actions.pending || isIncomplete} onClick={onReject}>
        {text("reject")}
      </Button>
      <Typography.Text className="side-panel__hint" type="secondary">{text("approveHint")}</Typography.Text>
    </>
  );
};

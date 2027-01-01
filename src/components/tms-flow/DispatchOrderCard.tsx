/** Thẻ một đơn trong cột trái của Điều phối; bấm cả thẻ là chọn đơn đó. */
import { Button, Radio, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { RouteEnds } from "@/components/tms-flow/RouteEnds";
import { StatusTag } from "@/components/ui/StatusTag";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { DispatchOrder } from "@/hooks/tms-flow/useDispatchOrders";
import type { StatusTone } from "@/types/status.types";
import { placeName } from "@/utils/loads/loadListRow";

interface DispatchOrderCardProps {
  onFill: () => void;
  order: DispatchOrder;
}

export const DispatchOrderCard = ({ onFill, order }: DispatchOrderCardProps) => {
  const { t } = useTranslation();
  const format = useLoadFormat();
  const { gapCount, isLocked, load, suggestions } = order;
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.orders.${key}`, values);

  const status = (): { label: string; tone: StatusTone } => {
    if (suggestions.length > 0) return { label: text("suggested"), tone: "suggestion" };
    return isLocked
      ? { label: text("incomplete"), tone: "neutral" }
      : { label: text("waiting"), tone: "warning" };
  };
  const { requestedDeliveryDate: delivery, requestedPickupDate: pickup } = load;
  const facts = [
    pickup && text("pickup", { time: format.dayTime(pickup) }),
    format.weight(load),
    format.volume(load),
  ].filter(Boolean).join(", ");

  return (
    <>
      <Radio disabled={isLocked} value={load.id}>
        <span className="choice-card__head">
          <Typography.Text strong>
            {text("item", { number: load.number, customer: load.customerName ?? load.name })}
          </Typography.Text>
          <StatusTag {...status()} />
        </span>
        <span className="choice-card__route">
          <RouteEnds
            from={placeName(load.originAddressCity, load.originAddressState) || t("loadList.noPlace")}
            to={placeName(load.destinationAddressCity, load.destinationAddressState) || t("loadList.noPlace")}
          />
          {delivery ? (
            <span className="choice-card__time">
              <span>{text("deliverBy")}</span>
              <strong>{format.deliveryTime(load)}</strong>
            </span>
          ) : null}
        </span>
        <span className="choice-card__facts">{facts || t("loadList.noSchedule")}</span>
        {isLocked ? (
          <Typography.Text className="choice-card__facts" type="danger">
            {load.weightLbs ? text("gaps", { count: gapCount }) : text("noWeight")}
          </Typography.Text>
        ) : null}
      </Radio>
      {isLocked ? (
        <Button className="choice-card__action" onClick={onFill} size="small" type="link">
          {text("fill")}
        </Button>
      ) : null}
    </>
  );
};

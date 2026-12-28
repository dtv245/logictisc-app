/** Bước 1 của Điều phối: chọn một đơn chờ xe, dặn thêm cho AI rồi cho app xếp xe. */
import { RobotOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Empty, Flex, Input, Radio, Segmented, Skeleton, Tag, theme, Tooltip, Typography } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { LoadQuickView } from "@/components/loads/LoadQuickView";
import { StatusTag } from "@/components/ui/StatusTag";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { DispatchOrder, useDispatchOrders } from "@/hooks/tms-flow/useDispatchOrders";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { placeName } from "@/utils/loads/loadListRow";
import { statusColors } from "@/utils/status/statusPalette";

const INSTRUCTIONS_MAX = 2000;

const OrderOption = ({ onFill, order }: { onFill: () => void; order: DispatchOrder }) => {
  const { t } = useTranslation();
  const format = useLoadFormat();
  const { gapCount, isLocked, load, suggestions } = order;
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.orders.${key}`, values);

  const schedule = [
    load.requestedPickupDate && text("pickup", { time: format.dayTime(load.requestedPickupDate) }),
    load.requestedDeliveryDate && text("delivery", { time: format.deliveryTime(load) }),
  ].filter(Boolean).join(", ");
  const cargo = [format.weight(load), format.volume(load)].filter(Boolean).join(", ");

  return (
    <li className="dispatch-order">
      <Radio disabled={isLocked} value={load.id}>
        <Flex align="center" gap={8} wrap>
          <Typography.Text strong>
            {text("item", { number: load.number, customer: load.customerName ?? load.name })}
          </Typography.Text>
          {suggestions.length > 0 ? <StatusTag label={text("suggested")} tone="suggestion" /> : null}
        </Flex>
        <span className="dispatch-order__line">
          {text("route", {
            from: placeName(load.originAddressCity, load.originAddressState) || t("loadList.noPlace"),
            to: placeName(load.destinationAddressCity, load.destinationAddressState) || t("loadList.noPlace"),
          })}
        </span>
        <span className="dispatch-order__line dispatch-order__line--muted">{schedule || t("loadList.noSchedule")}</span>
        {cargo ? <span className="dispatch-order__line dispatch-order__line--muted">{cargo}</span> : null}
        {isLocked ? (
          <Typography.Text className="dispatch-order__line" type="danger">
            {load.weightLbs ? text("gaps", { count: gapCount }) : text("noWeight")}
          </Typography.Text>
        ) : null}
      </Radio>
      {isLocked ? (
        <Button className="dispatch-order__fill" onClick={onFill} size="small" type="link">
          {text("fill")}
        </Button>
      ) : null}
    </li>
  );
};

interface DispatchLoadPickerProps {
  canRun: boolean;
  isAiOff: boolean;
  isRunning: boolean;
  onRun: (instructions: string) => void;
  queue: ReturnType<typeof useDispatchOrders>;
}

export function DispatchLoadPicker({ canRun, isAiOff, isRunning, onRun, queue }: DispatchLoadPickerProps) {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const [onlySuggested, setOnlySuggested] = useState(false);
  const [filling, setFilling] = useState<string>();
  const [instructions, setInstructions] = useState("");

  const { isTotalLowerBound, orders, selected, total } = queue;
  const suggestedCount = orders.filter(({ suggestions }) => suggestions.length > 0).length;
  const isFiltered = onlySuggested && suggestedCount > 0;
  const visible = isFiltered ? orders.filter(({ suggestions }) => suggestions.length > 0) : orders;
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.${key}`, values);
  const runBlocked = isAiOff ? text("run.off") : canRun ? undefined : text("run.forbidden");

  const list = () => {
    if (queue.isLoading) return <Skeleton active className="table-card__state" paragraph={{ rows: 6 }} title={false} />;
    if (queue.error) {
      return (
        <Alert
          action={<Button loading={queue.refetching} onClick={queue.refetch} size="small">{t("actions.retry")}</Button>}
          className="table-card__state"
          description={apiErrorText(queue.error, t, "")}
          message={text("orders.error")}
          showIcon
          type="error"
        />
      );
    }
    const more = queue.hasMore && !isFiltered ? (
      <Button block loading={queue.isLoadingMore} onClick={queue.loadMore} type="text">
        {text("orders.more")}
      </Button>
    ) : null;
    if (visible.length === 0) {
      return (
        <Empty
          className="dispatch-empty"
          description={queue.from ? text("orders.emptyFrom", { place: queue.from }) : text("orders.empty")}
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        >
          {more}
        </Empty>
      );
    }
    return (
      <Radio.Group
        aria-label={text("orders.title")}
        className="dispatch-orders"
        name="dispatch-order"
        onChange={(event) => queue.select(event.target.value)}
        value={selected?.load.id ?? null}
      >
        <ul className="plain-list">
          {visible.map((order) => (
            <OrderOption key={order.load.id} onFill={() => setFilling(order.load.id)} order={order} />
          ))}
        </ul>
        {more}
      </Radio.Group>
    );
  };

  return (
    <Card
      className="dispatch-card dispatch-card--orders"
      data-testid="dispatch-orders"
      extra={
        queue.isLoading || queue.error ? null : (
          <Typography.Text type="secondary">
            {text(isTotalLowerBound ? "orders.countAtLeast" : "orders.count", { count: total })}
          </Typography.Text>
        )
      }
      title={text("orders.title")}
    >
      {queue.from ? (
        <Flex align="center" className="dispatch-card__filter" gap={8} justify="space-between" wrap>
          <Tag>{text("orders.from", { place: queue.from })}</Tag>
          <Button onClick={queue.clearFrom} size="small" type="link">{text("orders.clearFrom")}</Button>
        </Flex>
      ) : null}
      {suggestedCount > 0 ? (
        <Segmented
          block
          className="dispatch-card__filter"
          onChange={(value) => setOnlySuggested(value === "suggested")}
          options={[
            { label: text("orders.filterAll"), value: "all" },
            { label: text("orders.filterSuggested", { count: suggestedCount }), value: "suggested" },
          ]}
          value={isFiltered ? "suggested" : "all"}
        />
      ) : null}
      {list()}
      <Flex className="dispatch-card__footer" gap={12} vertical>
        <Typography.Text type="secondary">{text("orders.one")}</Typography.Text>
        <Flex gap={8} vertical>
          <label htmlFor="dispatch-instructions">
            <RobotOutlined style={{ color: statusColors("suggestion", token).text }} /> {text("instructions.label")}
          </label>
          <Input.TextArea
            autoSize={{ minRows: 2, maxRows: 5 }}
            disabled={Boolean(runBlocked)}
            id="dispatch-instructions"
            maxLength={INSTRUCTIONS_MAX}
            onChange={(event) => setInstructions(event.target.value)}
            placeholder={text("instructions.placeholder")}
            value={instructions}
          />
        </Flex>
        <Tooltip title={runBlocked}>
          <Button
            block
            data-testid="dispatch-run"
            disabled={Boolean(runBlocked) || !selected || selected.isLocked}
            loading={isRunning}
            onClick={() => onRun(instructions.trim())}
            type={selected && selected.suggestions.length === 0 ? "primary" : "default"}
          >
            {text(selected?.suggestions.length ? "run.again" : "run.first")}
          </Button>
        </Tooltip>
      </Flex>
      <LoadQuickView id={filling} onClose={() => { setFilling(undefined); queue.refetch(); }} />
    </Card>
  );
}

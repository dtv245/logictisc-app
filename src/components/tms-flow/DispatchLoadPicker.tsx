/** Cột trái của Hàng chờ và Chờ duyệt: chọn một đơn để xem xe phù hợp. */
import { Alert, Button, Empty, Flex, Radio, Skeleton, Tag } from "antd";
import { Inbox } from "lucide-react";
import { useState, type KeyboardEvent, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";

import { LoadQuickView } from "@/components/loads/LoadQuickView";
import { DispatchOrderCard } from "@/components/tms-flow/DispatchOrderCard";
import { SidePanel } from "@/components/tms-flow/SidePanel";
import { useWorkspace } from "@/components/tms-flow/WorkspaceContext";
import { LinkButton } from "@/components/ui/LinkButton";
import { routes } from "@/constants/routes";
import type { DispatchOrder, useDispatchOrders } from "@/hooks/tms-flow/useDispatchOrders";
import { apiErrorText } from "@/utils/http/apiErrorText";

interface DispatchLoadPickerProps {
  /** Tab Chờ duyệt: chỉ các đơn đang có đề xuất. */
  isPending: boolean;
  queue: ReturnType<typeof useDispatchOrders>;
}

export function DispatchLoadPicker({ isPending, queue }: DispatchLoadPickerProps) {
  const { t } = useTranslation();
  const { panels } = useWorkspace();
  const [filling, setFilling] = useState<string>();
  const { isTotalLowerBound, orders, selected, total } = queue;
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.orders.${key}`, values);
  const title = text(isPending ? "pendingTitle" : "title");
  const isKnown = !queue.isLoading && !queue.error;

  /**
   * Bấm vào một đơn thì mở luôn cột xe. Phím mũi tên chỉ đổi đơn (trình duyệt báo `detail` bằng 0)
   * để không mất chỗ trong danh sách; muốn sang cột xe thì nhấn Enter.
   */
  const reveal = ({ isLocked }: DispatchOrder) => ({
    onClick: ({ detail }: MouseEvent) => {
      if (detail > 0 && !isLocked) panels.open("detail");
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === "Enter" && event.target instanceof HTMLInputElement) panels.open("detail");
    },
  });

  const emptyText = () => {
    if (isPending) return text("emptyPending");
    return queue.from ? text("emptyFrom", { place: queue.from }) : text("empty");
  };

  const list = () => {
    if (queue.isLoading) return <Skeleton active paragraph={{ rows: 8 }} title={false} />;
    if (queue.error) {
      return (
        <Alert
          action={<Button loading={queue.refetching} onClick={queue.refetch} size="small">{t("actions.retry")}</Button>}
          description={apiErrorText(queue.error, t, "")}
          message={text(isPending ? "pendingError" : "error")}
          showIcon
          type="error"
        />
      );
    }
    const more = queue.hasMore ? (
      <Button block loading={queue.isLoadingMore} onClick={queue.loadMore} type="text">
        {text("more")}
      </Button>
    ) : null;
    if (orders.length === 0) {
      return (
        <Empty className="side-panel__empty" description={emptyText()} image={Empty.PRESENTED_IMAGE_SIMPLE}>
          {more}
        </Empty>
      );
    }
    return (
      <>
        <Radio.Group
          aria-label={title}
          className="choice-list"
          name="dispatch-order"
          onChange={(event) => queue.select(event.target.value)}
          value={selected?.load.id ?? null}
        >
          <ul className="plain-list">
            {orders.map((order) => (
              // Ô chọn bên trong mới là phần tương tác, thẻ chỉ nghe lại lần bấm đó.
              <li className="choice-card" key={order.load.id} {...reveal(order)}>
                <DispatchOrderCard onFill={() => setFilling(order.load.id)} order={order} />
              </li>
            ))}
          </ul>
        </Radio.Group>
        {more}
      </>
    );
  };

  return (
    <SidePanel
      badge={isKnown ? total : undefined}
      count={isKnown ? text(isTotalLowerBound ? "countAtLeast" : "count", { count: total }) : undefined}
      icon={<Inbox />}
      side="list"
      testId="dispatch-orders"
      title={title}
    >
      {queue.from ? (
        <Flex align="center" gap={8} justify="space-between" wrap>
          <Tag>{text("from", { place: queue.from })}</Tag>
          <Button onClick={queue.clearFrom} size="small" type="link">{text("clearFrom")}</Button>
        </Flex>
      ) : null}
      {list()}
      {isPending ? (
        <LinkButton block to={`${routes.tmsFlow.dispatch}?tab=history`} type="link">
          {t("dispatchBoard.history.title")}
        </LinkButton>
      ) : null}
      <LoadQuickView id={filling} onClose={() => { setFilling(undefined); queue.refetch(); }} />
    </SidePanel>
  );
}

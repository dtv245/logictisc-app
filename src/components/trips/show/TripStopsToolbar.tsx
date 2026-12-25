/** Thanh tóm tắt điểm dừng của chuyến và các nút lập kế hoạch: sắp xếp thứ tự, gắn đơn hàng. */
import { ClockCircleOutlined, NodeIndexOutlined, OrderedListOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Space, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { formatTripDuration } from "@/utils/trips/tripDisplay";

import styles from "./TripShowPage.module.css";

export interface TripStopsToolbarProps {
  stopCount: number;
  completedCount: number;
  totalDwellMinutes: number;
  canPlan: boolean;
  isPlanning: boolean;
  isReordering: boolean;
  canSaveOrder: boolean;
  onStartReorder: () => void;
  onCancelReorder: () => void;
  onSaveOrder: () => void;
  onToggleAttach: () => void;
}

export const TripStopsToolbar = ({
  stopCount,
  completedCount,
  totalDwellMinutes,
  canPlan,
  isPlanning,
  isReordering,
  canSaveOrder,
  onStartReorder,
  onCancelReorder,
  onSaveOrder,
  onToggleAttach,
}: TripStopsToolbarProps) => {
  const { t } = useTranslation();

  return (
    <div className={styles.stopsSummaryBar}>
      <Space size={12} wrap>
        <NodeIndexOutlined style={{ color: "#2563eb", fontSize: 16 }} />
        <Typography.Text strong>
          {t("trips.stops.summaryCompleted", {
            defaultValue: "Đã hoàn thành {{completed}}/{{total}} điểm dừng",
            completed: completedCount,
            total: stopCount,
          })}
        </Typography.Text>
        {totalDwellMinutes > 0 ? (
          <Space size={6}>
            <ClockCircleOutlined style={{ color: "#64748b" }} />
            <Typography.Text type="secondary">
              {t("trips.stops.totalDwell", {
                defaultValue: "Tổng thời gian dừng",
              })}
              :{" "}
              <Typography.Text strong>
                {formatTripDuration(totalDwellMinutes, t)}
              </Typography.Text>
            </Typography.Text>
          </Space>
        ) : null}
      </Space>

      {canPlan ? (
        <div className={styles.stopsSummaryActions}>
          {isReordering ? (
            <>
              <Button
                size="small"
                onClick={onCancelReorder}
                disabled={isPlanning}
              >
                {t("actions.cancel", "Hủy")}
              </Button>
              <Button
                size="small"
                type="primary"
                loading={isPlanning}
                disabled={!canSaveOrder}
                onClick={onSaveOrder}
                data-testid="trip-stop-order-save"
              >
                {t("trips.stops.reorderSave", "Lưu thứ tự")}
              </Button>
            </>
          ) : (
            <>
              {stopCount > 1 ? (
                <Button
                  size="small"
                  icon={<OrderedListOutlined />}
                  onClick={onStartReorder}
                  data-testid="trip-stop-reorder-btn"
                >
                  {t("trips.stops.reorder", "Sắp xếp thứ tự")}
                </Button>
              ) : null}
              <Button
                size="small"
                type="primary"
                icon={<PlusOutlined />}
                onClick={onToggleAttach}
                data-testid="trip-attach-load-toggle"
              >
                {t("trips.stops.attachLoad", "Gắn đơn hàng")}
              </Button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
};

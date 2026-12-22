import { Alert, Button } from "antd";
import { RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { DispatchSelectionState } from "@/hooks/tms-flow/useDispatchSelection";
import type { TmsLoadCollection, TmsQueueFilter } from "@/types/tms-flow/tmsFlow.types";
import { describeTmsError } from "@/utils/tms-flow/presentation";

interface DispatchQueueAlertsProps {
  approvalsOnly: boolean;
  filter: TmsQueueFilter;
  refreshFailed: boolean;
  approvalsError: unknown;
  trucksError: unknown;
  riskError: unknown;
  unassignedError: unknown;
  invalidFilter: boolean;
  selection: DispatchSelectionState;
  showReturnToCompleted: boolean;
  /** Collection behind the active queue; warns when it was truncated. */
  collection: TmsLoadCollection | undefined;
  onRetryApprovals: () => void;
  onRetryTrucks: () => void;
  onRetryRisk: () => void;
  onRetryUnassigned: () => void;
  onClearFilters: () => void;
  onReturnToCompleted: () => void;
}

/** Load errors and selection notices shown above the dispatch queue. */
export function DispatchQueueAlerts({
  approvalsOnly,
  filter,
  refreshFailed,
  approvalsError,
  trucksError,
  riskError,
  unassignedError,
  invalidFilter,
  selection,
  showReturnToCompleted,
  collection,
  onRetryApprovals,
  onRetryTrucks,
  onRetryRisk,
  onRetryUnassigned,
  onClearFilters,
  onReturnToCompleted,
}: DispatchQueueAlertsProps) {
  const { t } = useTranslation();
  return (
    <>
      {!approvalsOnly && refreshFailed ? (
        <Alert
          className="tms-refresh-warning"
          message={t("tmsDispatch.refresh.failed")}
          showIcon
          type="warning"
        />
      ) : null}

      {approvalsError ? (
        <Alert
          action={
            <Button
              icon={<RefreshCw size={14} aria-hidden="true" />}
              onClick={onRetryApprovals}
            >
              Thử lại
            </Button>
          }
          message="Không tải được đề xuất AI"
          description={`${describeTmsError(approvalsError)} Hàng đợi vẫn khả dụng; đề xuất chờ duyệt và trạng thái AI chưa được hiển thị.`}
          showIcon
          type="warning"
        />
      ) : null}

      {trucksError ? (
        <Alert
          action={
            <Button
              icon={<RefreshCw size={14} aria-hidden="true" />}
              onClick={onRetryTrucks}
            >
              Thử lại
            </Button>
          }
          message="Không tải được vị trí xe"
          description={`${describeTmsError(trucksError)} Bản đồ tuyến chưa hiển thị xe cho đến khi có dữ liệu.`}
          showIcon
          type="warning"
        />
      ) : null}

      {!approvalsOnly && (filter === "at-risk" || filter === "overdue") && riskError ? (
        <Alert
          action={
            <Button
              icon={<RefreshCw size={14} aria-hidden="true" />}
              onClick={onRetryRisk}
            >
              Thử lại
            </Button>
          }
          message="Không tải được danh sách lô hàng rủi ro"
          description={describeTmsError(riskError)}
          showIcon
          type="warning"
        />
      ) : null}

      {!approvalsOnly && filter === "unassigned" && unassignedError ? (
        <Alert
          action={
            <Button
              icon={<RefreshCw size={14} aria-hidden="true" />}
              onClick={onRetryUnassigned}
            >
              Thử lại
            </Button>
          }
          message="Không tải được danh sách lô hàng chưa phân công"
          description={describeTmsError(unassignedError)}
          showIcon
          type="warning"
        />
      ) : null}

      {invalidFilter ? (
        <Alert
          data-testid="dispatch-invalid-filter"
          message={t("tmsDispatch.queue.invalidFilter", { defaultValue: "Bộ lọc không hợp lệ; đang hiển thị toàn bộ lô hàng." })}
          showIcon
          type="info"
        />
      ) : null}

      {!approvalsOnly && selection.status === "loading" ? (
        <Alert
          message={t("tmsDispatch.selection.loading", { defaultValue: "Đang tìm lô hàng này…" })}
          showIcon
          type="info"
        />
      ) : null}
      {!approvalsOnly && selection.status === "not-found" ? (
        <Alert
          message={t("tmsDispatch.selection.notFound", { defaultValue: "Không tìm thấy lô này. Có thể lô đã bị xóa hoặc bạn không có quyền xem." })}
          showIcon
          type="warning"
        />
      ) : null}
      {!approvalsOnly && selection.status === "hidden" ? (
        <Alert
          action={(
            <Button
              onClick={onClearFilters}
              size="small"
            >
              {t("tmsDispatch.selection.clearFilters", { defaultValue: "Bỏ lọc để xem" })}
            </Button>
          )}
          message={t("tmsDispatch.selection.hidden", { defaultValue: "Lô này đang bị ẩn do bộ lọc." })}
          showIcon
          type="info"
        />
      ) : null}
      {!approvalsOnly && selection.status === "error" ? (
        <Alert
          action={(
            <Button onClick={selection.retry} size="small">
              {t("tmsDispatch.selection.retry", { defaultValue: "Thử lại" })}
            </Button>
          )}
          description={describeTmsError(selection.error)}
          message={t("tmsDispatch.selection.error", { defaultValue: "Chưa tải được thông tin lô hàng này." })}
          showIcon
          type="error"
        />
      ) : null}
      {!approvalsOnly && selection.status === "selected" && selection.outsideQueue ? (
        <Alert
          message={t("tmsDispatch.selection.outsideQueue", { defaultValue: "Lô này đã mở nhưng chưa nằm trong phần danh sách hiện đang tải." })}
          showIcon
          type="info"
        />
      ) : null}

      {!approvalsOnly && showReturnToCompleted ? (
        <Button
          className="tms-control-button"
          onClick={onReturnToCompleted}
        >
          {t("tmsDispatch.summary.returnToCompleted")}
        </Button>
      ) : null}

      {!approvalsOnly && collection?.truncated ? (
        <Alert
          message={`Hàng đợi đang hiển thị ${collection.items.length.toLocaleString("vi-VN")}/${collection.totalItems.toLocaleString("vi-VN")} lô hàng đầu tiên`}
          description="Kéo xuống cuối danh sách để tải thêm các trang tiếp theo từ hệ thống."
          showIcon
          type="warning"
        />
      ) : null}
    </>
  );
}

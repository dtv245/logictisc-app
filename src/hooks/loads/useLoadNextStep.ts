/** Bước tiếp theo của một đơn và địa chỉ của nó, theo thông tin còn thiếu và quyền của người dùng. */
import { useCan } from "@refinedev/core";

import { loadShowPath } from "@/constants/routes";
import { useAiFeatures } from "@/hooks/ai/useAiFeatures";
import { useLoadsAiOverview } from "@/hooks/ai/useLoadsAiOverview";
import type { Load } from "@/types/loads/load.types";
import { loadNextStep } from "@/utils/loads/loadListRow";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";

/** `pageLoadIds`: mã các đơn cùng trang bảng, để cả trang chỉ hỏi thông tin thiếu một lượt. */
export const useLoadNextStep = (load: Load, pageLoadIds?: string[]) => {
  const { enabled } = useAiFeatures();
  const { getOverview } = useLoadsAiOverview(pageLoadIds?.length ? pageLoadIds : [load.id], enabled);
  const { data: invoiceAccess } = useCan({ action: "BILLING_GENERATE", resource: "invoices" });
  const overview = getOverview(load.id);
  const hasBlockingGaps = (overview?.blockingGapsCount ?? 0) > 0;
  const step = loadNextStep(load, hasBlockingGaps);
  const paths = {
    complete: loadShowPath(load.id, "missing"),
    dispatch: buildTmsUrl("dispatch", { shipmentId: load.id }),
    track: buildTmsUrl("liveTracking", { shipmentId: load.id, truckId: load.assignedTruckId }),
    invoice: loadShowPath(load.id, "financial"),
  };
  const next = step && (step !== "invoice" || invoiceAccess?.can === true) ? { step, to: paths[step] } : null;

  return {
    hasBlockingGaps,
    /** Backend đã kiểm tra đơn này; chưa có câu trả lời thì không được nói là đủ thông tin. */
    isInfoChecked: overview !== undefined,
    next,
  };
};

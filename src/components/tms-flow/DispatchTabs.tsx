/** Ba tab của Điều phối trên thanh đầu trang, mỗi tab kèm số việc đang có. */
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { PageTabs } from "@/components/ui/PageTabs";
import { routes } from "@/constants/routes";
import { useDispatchTab } from "@/hooks/tms-flow/useDispatchTab";
import { useInfiniteTmsUnassignedLoads, usePendingSuggestions } from "@/hooks/tms-flow/useTmsQueries";
import { useRunningTripCount } from "@/hooks/trips/useRunningTripCount";

const { dispatch, liveTracking, pending: pendingPath } = routes.tmsFlow;
const PATH = { history: pendingPath, pending: pendingPath, queue: dispatch, tracking: liveTracking };

export const DispatchTabs = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { canView, tab } = useDispatchTab();
  const running = useRunningTripCount();
  const waiting = useInfiniteTmsUnassignedLoads().data?.pages;
  const pending = usePendingSuggestions({ enabled: canView }).data;
  // Backend cũ chỉ cho biết "từ 20 đơn"; số chưa chắc thì không ghi lên tab.
  const isExact = waiting?.every(({ countIsLowerBound }) => !countIsLowerBound);

  return (
    <PageTabs
      activeKey={PATH[tab]}
      items={[
        { count: isExact ? waiting?.at(-1)?.page.totalItems : undefined, key: dispatch, label: t("dispatchBoard.views.queue") },
        { count: running, key: liveTracking, label: t("dispatchBoard.views.tracking") },
        ...(canView
          ? [{ count: pending && new Set(pending.map(({ loadId }) => loadId)).size, key: pendingPath, label: t("dispatchBoard.views.pending") }]
          : []),
      ]}
      label={t("dispatchBoard.title")}
      onChange={navigate}
    />
  );
};

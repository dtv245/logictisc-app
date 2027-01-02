/** Tab của Điều phối trên thanh đầu trang: hàng chờ xếp xe và bản đồ theo dõi. */
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";

import { PageTabs } from "@/components/ui/PageTabs";
import { routes } from "@/constants/routes";
import { useRunningTripCount } from "@/hooks/trips/useRunningTripCount";

const { dispatch, liveTracking } = routes.tmsFlow;

export const DispatchTabs = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const running = useRunningTripCount();

  return (
    <PageTabs
      activeKey={pathname === liveTracking ? liveTracking : dispatch}
      items={[
        { key: dispatch, label: t("dispatchBoard.views.queue") },
        { count: running, key: liveTracking, label: t("dispatchBoard.views.tracking") },
      ]}
      label={t("dispatchBoard.title")}
      onChange={navigate}
    />
  );
};

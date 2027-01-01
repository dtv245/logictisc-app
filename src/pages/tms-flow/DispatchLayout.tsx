/** Trang cha của Điều phối: thanh đầu trang, ba tab và bản đồ chung cho cả ba. */
import { useCan } from "@refinedev/core";
import { Plus } from "lucide-react";
import { Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation, useSearchParams } from "react-router-dom";

import { DispatchTabs } from "@/components/tms-flow/DispatchTabs";
import { DispatchWorkspace } from "@/components/tms-flow/DispatchWorkspace";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { routes } from "@/constants/routes";
import { useDispatchTab } from "@/hooks/tms-flow/useDispatchTab";
import { drawerLocationState } from "@/utils/router/backgroundLocation";

/** Các khóa trên địa chỉ trang chỉ đích danh một đơn hoặc một xe. */
const SELECTION_KEYS = ["shipment", "load", "decision", "q", "truck"];

const CreateLoadButton = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const canCreate = useCan({ action: "create", resource: "loads" }).data?.can === true;
  return canCreate ? (
    <LinkButton
      icon={<Plus aria-hidden size={16} />}
      state={drawerLocationState(location)}
      to={routes.resources.loads.create}
      type="primary"
    >
      {t("loadList.create")}
    </LinkButton>
  ) : null;
};

export function DispatchLayout() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const { tab } = useDispatchTab();
  const canListTrucks = useCan({ action: "list", resource: "trucks" }).data?.can !== false;
  const [updatedAt, setUpdatedAt] = useState<number>();

  // Mỗi tab là một gói tải riêng; chờ ở đây để bản đồ không bị gỡ ra trong lúc tải gói.
  const page = <Suspense fallback={null}><Outlet /></Suspense>;
  const hasMap = tab === "tracking" ? canListTrucks : tab !== "history";

  return (
    <div className="dispatch-layout">
      <PageHeader
        primary={<CreateLoadButton />}
        tabs={<DispatchTabs />}
        title={t("dispatchBoard.title")}
        updatedAt={updatedAt}
      />
      {hasMap ? (
        <DispatchWorkspace
          hasSelection={SELECTION_KEYS.some((key) => params.has(key))}
          setUpdatedAt={setUpdatedAt}
          tab={tab}
        >
          {page}
        </DispatchWorkspace>
      ) : page}
    </div>
  );
}

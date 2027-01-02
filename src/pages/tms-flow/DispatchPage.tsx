/** Điều phối: đơn chờ xe, đơn có đề xuất chờ duyệt, và các đề xuất trước đây. */
import { Skeleton } from "antd";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";

import { DispatchBoard } from "@/components/tms-flow/DispatchBoard";
import { DispatchHistory } from "@/components/tms-flow/DispatchHistory";
import { LinkButton } from "@/components/ui/LinkButton";
import { routes } from "@/constants/routes";
import { useDispatchTab } from "@/hooks/tms-flow/useDispatchTab";

export function DispatchPage() {
  const { t } = useTranslation();
  const { isLoading, tab } = useDispatchTab();
  if (tab !== "history") return <DispatchBoard isPending={tab === "pending"} />;

  return (
    <div className="resource-list-page">
      <div>
        <LinkButton icon={<ArrowLeft aria-hidden size={16} />} to={routes.tmsFlow.pending} type="text">
          {t("dispatchBoard.history.back")}
        </LinkButton>
      </div>
      {/* Chưa biết quyền thì chưa gọi danh sách đề xuất. */}
      {isLoading ? <Skeleton active /> : <DispatchHistory />}
    </div>
  );
}

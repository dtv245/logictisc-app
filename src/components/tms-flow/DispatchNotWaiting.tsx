/** Mở từ thông báo hoặc link cũ nhưng đơn không còn chờ xe: chỉ đường tới đúng chỗ. */
import { Alert } from "antd";
import { useTranslation } from "react-i18next";

import { LinkButton } from "@/components/ui/LinkButton";
import { loadShowPath, routes } from "@/constants/routes";
import { useInfiniteTmsRiskLoads } from "@/hooks/tms-flow/useTmsQueries";
import type { Load } from "@/types/loads/load.types";

/** Thông báo chỉ có số đơn; đơn bị nhắc thường nằm trong danh sách đơn có rủi ro. */
const useRiskLoad = (number: string | undefined) => {
  const risk = useInfiniteTmsRiskLoads({ enabled: number !== undefined, pageSize: 50 });
  return risk.data?.pages.flatMap(({ page }) => page.items).find((load) => String(load.number) === number);
};

export function DispatchNotWaiting({ load: known, number }: { load?: Load; number?: string }) {
  const { t } = useTranslation();
  const found = useRiskLoad(known ? undefined : number);
  const load = known ?? found;
  const reason = load?.assignedTruckId ? "assigned" : (load ?? number) ? "missing" : "unreadable";

  return (
    <Alert
      action={
        <LinkButton size="small" to={load ? loadShowPath(load.id) : routes.resources.loads.list}>
          {t(`dispatchBoard.notWaiting.${load ? "open" : "list"}`)}
        </LinkButton>
      }
      className="action-alert"
      data-testid="dispatch-not-waiting"
      message={t(`dispatchBoard.notWaiting.${reason}`, { number: load?.number ?? number })}
      showIcon
      type="info"
    />
  );
}

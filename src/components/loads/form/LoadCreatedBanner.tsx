/** Dải báo đã tạo đơn, nằm trên form trống để nhập đơn kế tiếp. */
import { Alert, Flex } from "antd";
import { useTranslation } from "react-i18next";

import { LinkButton } from "@/components/ui/LinkButton";
import { loadShippingConfirmationPath, loadShowPath, routes } from "@/constants/routes";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { LoadView } from "@/types/handoff.generated";
import { placeName } from "@/utils/loads/loadListRow";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";

export interface CreatedLoad {
  load: LoadView;
  /** Lý do chưa lưu được các dòng hàng; đơn thì đã tạo xong. */
  itemsError?: string;
}

export function LoadCreatedBanner({ created: { itemsError, load }, onClose }: { created: CreatedLoad; onClose: () => void }) {
  const { t } = useTranslation();
  const { dayTime } = useLoadFormat();
  const id = String(load.id);
  const route = [placeName(load.originAddressCity), placeName(load.destinationAddressCity)].filter(Boolean).join(" → ");
  const pickup = load.requestedPickupDate ? t("loadList.route.pickup", { time: dayTime(load.requestedPickupDate) }) : "";

  return (
    <Alert
      action={
        <Flex gap={8} wrap>
          <LinkButton to={routes.resources.loads.list}>{t("loadForm.created.toList")}</LinkButton>
          <LinkButton data-testid="load-created-print" to={loadShippingConfirmationPath(id)}>{t("loadDetail.actions.print")}</LinkButton>
          {itemsError ? (
            <LinkButton data-testid="load-created-open" to={loadShowPath(id)} type="primary">{t("loadForm.created.open")}</LinkButton>
          ) : (
            <LinkButton data-testid="load-created-dispatch" to={buildTmsUrl("dispatch", { shipmentId: id })} type="primary">
              {t("loadForm.created.dispatch")}
            </LinkButton>
          )}
        </Flex>
      }
      className="action-alert"
      closable
      data-testid="load-created-banner"
      description={itemsError ? t("loadForm.created.itemsFailed", { reason: itemsError }) : [[load.customerName, route].filter(Boolean).join(", "), pickup].filter(Boolean).join(". ")}
      message={t("loadForm.created.title", { number: load.number })}
      onClose={onClose}
      showIcon
      type={itemsError ? "warning" : "success"}
    />
  );
}

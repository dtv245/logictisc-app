/** Đầu trang chi tiết đơn: đường dẫn, số đơn, tình trạng và các lệnh người dùng được làm. */
import { Button } from "antd";
import { AlertTriangle, Pencil, Printer } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { LoadStatusTags } from "@/components/loads/LoadStatusTags";
import { useCanEditLoad } from "@/components/loads/useCanEditLoad";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusTag } from "@/components/ui/StatusTag";
import { loadShippingConfirmationPath, routes } from "@/constants/routes";
import { useLoadNextStep } from "@/hooks/loads/useLoadNextStep";
import type { Load } from "@/types/loads/load.types";
import { isLoadFinalStatus } from "@/utils/loads/loadMutability";
import { drawerLocationState } from "@/utils/router/backgroundLocation";

interface LoadShowHeaderProps {
  load: Load;
  onReportException: () => void;
}

export function LoadShowHeader({ load, onReportException }: LoadShowHeaderProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const canEdit = useCanEditLoad();
  const { hasBlockingGaps, next } = useLoadNextStep(load);
  const list = routes.resources.loads.list;
  const isClosed = isLoadFinalStatus(load.status) || Boolean(load.cancelledAt);

  const editButton = canEdit && !isClosed ? (
    <LinkButton
      icon={<Pencil aria-hidden size={16} />}
      state={drawerLocationState(location)}
      to={routes.resources.loads.edit.replace(":id", encodeURIComponent(load.id))}
    >
      {t("actions.edit")}
    </LinkButton>
  ) : null;
  const invoiceButton = next?.step === "invoice" ? (
    <LinkButton to={next.to} type="primary">{t("loadList.nextSteps.invoice")}</LinkButton>
  ) : null;

  return (
    <PageHeader
      breadcrumb={[
        <Link key="loads" to={list}>{t("navigation.items.loads")}</Link>,
        String(load.number),
      ]}
      extra={
        <>
          <LinkButton icon={<Printer aria-hidden size={16} />} to={loadShippingConfirmationPath(load.id)}>
            {t("loadDetail.actions.print")}
          </LinkButton>
          {canEdit ? (
            <Button data-testid="load-exception-report" icon={<AlertTriangle aria-hidden size={16} />} onClick={onReportException}>
              {t("loadDetail.exceptions.report")}
            </Button>
          ) : null}
          {invoiceButton ? editButton : null}
        </>
      }
      onBack={() => navigate(list)}
      primary={invoiceButton ?? editButton}
      summary={load.name}
      tag={
        <>
          <LoadStatusTags hasBlockingGaps={hasBlockingGaps} load={load} />
          {load.isHazmat ? (
            <StatusTag
              label={[t("loadDetail.facts.hazmat"), load.hazmatClass].filter(Boolean).join(" ")}
              tone="urgent"
            />
          ) : null}
        </>
      }
      title={t("loadList.quickViewTitle", { number: load.number })}
    />
  );
}

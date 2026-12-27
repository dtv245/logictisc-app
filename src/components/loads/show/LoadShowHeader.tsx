/** Đầu trang chi tiết đơn: đường dẫn, số đơn, tình trạng và các lệnh người dùng được làm. */
import { EditOutlined, PrinterOutlined, WarningOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

import { LoadStatusTags } from "@/components/loads/LoadStatusTags";
import { useCanEditLoad } from "@/components/loads/useCanEditLoad";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusTag } from "@/components/ui/StatusTag";
import { loadShippingConfirmationPath, routes } from "@/constants/routes";
import { useLoadNextStep } from "@/hooks/loads/useLoadNextStep";
import type { Load } from "@/types/loads/load.types";
import { isLoadFinalStatus } from "@/utils/loads/loadMutability";

interface LoadShowHeaderProps {
  load: Load;
  onReportException: () => void;
}

export function LoadShowHeader({ load, onReportException }: LoadShowHeaderProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const canEdit = useCanEditLoad();
  const { hasBlockingGaps, next } = useLoadNextStep(load);
  const list = routes.resources.loads.list;
  const isClosed = isLoadFinalStatus(load.status) || Boolean(load.cancelledAt);

  return (
    <PageHeader
      breadcrumb={[
        t("navigation.zones.operations"),
        <Link key="loads" to={list}>{t("navigation.items.loads")}</Link>,
        String(load.number),
      ]}
      extra={
        <>
          <LinkButton icon={<PrinterOutlined />} to={loadShippingConfirmationPath(load.id)}>
            {t("loadDetail.actions.print")}
          </LinkButton>
          {canEdit ? (
            <Button data-testid="load-exception-report" icon={<WarningOutlined />} onClick={onReportException}>
              {t("loadDetail.exceptions.report")}
            </Button>
          ) : null}
          {canEdit && !isClosed ? (
            <LinkButton
              icon={<EditOutlined />}
              to={routes.resources.loads.edit.replace(":id", encodeURIComponent(load.id))}
            >
              {t("actions.edit")}
            </LinkButton>
          ) : null}
          {next?.step === "invoice" ? (
            <LinkButton to={next.to} type="primary">{t("loadList.nextSteps.invoice")}</LinkButton>
          ) : null}
        </>
      }
      onBack={() => navigate(list)}
      showTitle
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

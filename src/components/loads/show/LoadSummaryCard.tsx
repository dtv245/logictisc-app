/** Thông tin chính của đơn, các mốc đã qua và việc duy nhất cần làm tiếp. */
import { Alert, Card, Descriptions, Flex, Steps, Typography } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { LinkButton } from "@/components/ui/LinkButton";
import { routes } from "@/constants/routes";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { useLoadItems } from "@/hooks/loads/useLoadItems";
import type { LoadJourney } from "@/hooks/loads/useLoadJourney";
import { useLoadNextStep } from "@/hooks/loads/useLoadNextStep";
import { useLoadNotice } from "@/hooks/loads/useLoadNotice";
import type { Load } from "@/types/loads/load.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { placeName } from "@/utils/loads/loadListRow";
import { buildLoadProgress } from "@/utils/loads/loadProgress";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";

interface LoadSummaryCardProps {
  journey: LoadJourney;
  load: Load;
}

const detailPath = (template: string, id: string) => template.replace(":id", encodeURIComponent(id));

const LoadFacts = ({ journey, load }: LoadSummaryCardProps) => {
  const { t } = useTranslation();
  const format = useLoadFormat();
  const { data: cargo } = useLoadItems(load.id);
  const none = t("loadList.noValue");
  const pieces = (cargo?.items ?? []).reduce((sum, { quantity }) => sum + quantity, 0);
  const km = format.distance(load);
  const from = placeName(load.originAddressCity) || t("loadList.noPlace");
  const to = placeName(load.destinationAddressCity) || t("loadList.noPlace");
  const { driver, trip } = journey;

  const facts: [string, ReactNode][] = [
    [
      "customer",
      <Link key="customer" to={detailPath(routes.resources.customers.show, load.customerId)}>
        {load.customerName ?? load.customerId}
      </Link>,
    ],
    ["reference", load.externalBrokerReference || none],
    ["type", format.type(load)],
    ["source", format.source(load)],
    ["route", t("loadDetail.facts.routeValue", { from, to })],
    ["distance", km ? `${km} km` : none],
    [
      "cargo",
      [
        pieces > 0 && t("loadList.facts.pieceCount", { count: pieces }),
        format.weight(load) ?? t("loadList.noWeight"),
        format.volume(load),
      ].filter(Boolean).join(", "),
    ],
    [
      "hazmat",
      load.isHazmat
        ? [t("loadList.facts.hazmatYes"), load.hazmatClass, load.unNumber].filter(Boolean).join(", ")
        : t("loadList.facts.hazmatNo"),
    ],
    ["trip", trip ? <Link key="trip" to={buildTmsUrl("tripShow", { tripId: trip.id })}>{trip.number}</Link> : none],
    ["vehicle", [trip?.truckNumber, driver.main?.driverName].filter(Boolean).join(", ") || none],
    ["dispatcher", load.assignedDispatcherName || none],
    ["notes", load.notes?.trim() || none],
  ];

  return (
    <Descriptions
      column={{ xs: 1, sm: 2, xl: 4 }}
      data-testid="load-facts"
      items={facts.map(([key, children]) => ({ key, label: t(`loadDetail.facts.${key}`), children }))}
      size="small"
    />
  );
};

const LoadNextStep = ({ journey, load }: LoadSummaryCardProps) => {
  const { t } = useTranslation();
  const { next } = useLoadNextStep(load);
  const notice = useLoadNotice(load);
  if (!next) return <Alert {...notice} showIcon />;
  // Biết chắc chuyến nào thì mở thẳng chuyến đó, không thì mở bản đồ xe.
  const to = next.step === "track" && journey.trip ? buildTmsUrl("tripShow", { tripId: journey.trip.id }) : next.to;

  return (
    <Alert
      action={
        <LinkButton data-testid="load-next-step" to={to} type="primary">
          {t(`loadList.nextSteps.${next.step}`)}
        </LinkButton>
      }
      className="action-alert"
      description={notice.message}
      message={<Typography.Text strong>{t(`loadDetail.next.${next.step}`)}</Typography.Text>}
      showIcon
      type={notice.type}
    />
  );
};

export function LoadSummaryCard({ journey, load }: LoadSummaryCardProps) {
  const { i18n, t } = useTranslation();
  const { dayTime } = useLoadFormat();
  const progress = buildLoadProgress(load);

  if (progress.kind === "cancelled") {
    return (
      <Card>
        <Flex gap={24} vertical>
          <LoadFacts journey={journey} load={load} />
          <Alert
            data-testid="load-progress-cancelled"
            description={
              progress.cancelledAt
                ? t("loadDetail.steps.cancelledAt", {
                    time: formatDateTime(progress.cancelledAt, { locale: toIntlLocale(i18n.language) }),
                  })
                : undefined
            }
            message={t("loadDetail.steps.cancelled")}
            showIcon
            type="warning"
          />
        </Flex>
      </Card>
    );
  }

  return (
    <Card>
      <Flex gap={24} vertical>
        <LoadFacts journey={journey} load={load} />
        <Steps
          aria-label={t("loadDetail.steps.label")}
          current={progress.current}
          data-testid="load-progress"
          items={progress.steps.map((step) => ({
            description: [
              step.at && dayTime(step.at),
              step.key === "dispatched" && journey.trip && t("tripList.quickView.title", { number: journey.trip.number }),
            ].filter(Boolean).join(", ") || undefined,
            status: step.status,
            title: t(`loadDetail.steps.${step.key}`),
          }))}
          labelPlacement="vertical"
          size="small"
        />
        <LoadNextStep journey={journey} load={load} />
      </Flex>
    </Card>
  );
}

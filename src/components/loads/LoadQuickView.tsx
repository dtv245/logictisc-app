/**
 * Ngăn xem nhanh của đơn hàng: tình trạng, tuyến, hàng hóa, khách, và đúng một nút cho bước tiếp theo.
 * Phần nào người dùng không có quyền đọc (chuyến xe) thì bỏ qua, không gọi API.
 */
import { useCan, useOne } from "@refinedev/core";
import { Alert, Button, Descriptions, Flex, Form, Timeline, Typography, type AlertProps, type FormInstance } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { LoadMissingInfo } from "@/components/loads/LoadMissingInfo";
import { LoadStatusTags } from "@/components/loads/LoadStatusTags";
import { TmsFlowMap } from "@/components/map/TmsFlowMap";
import { AsyncStateView } from "@/components/ui/AsyncState";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { loadShowPath, routes } from "@/constants/routes";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { useLoadItems } from "@/hooks/loads/useLoadItems";
import { useLoadMissingInfo, type LoadMissingInfoState } from "@/hooks/loads/useLoadMissingInfo";
import { useLoadNextStep } from "@/hooks/loads/useLoadNextStep";
import { useShipmentRoute } from "@/hooks/tms-flow/useShipmentRoute";
import { useTripsForLoad } from "@/hooks/tms-flow/useTripsForLoad";
import { useMinuteClock } from "@/hooks/useMinuteClock";
import { useQuickViewRecord } from "@/hooks/useQuickViewRecord";
import { ApiHttpError } from "@/lib/httpError";
import type { CustomerView } from "@/types/handoff.generated";
import type { Load } from "@/types/loads/load.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { telHref } from "@/utils/formatters/phone";
import { resolveAsyncState } from "@/utils/asyncStateModel";
import { resolveApiErrorMessage } from "@/utils/errorMessages";
import { loadAlert, loadNextStep, placeName, shortDuration } from "@/utils/loads/loadListRow";
import { toTmsShipment } from "@/utils/tms-flow/status";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";

interface LoadProps {
  load: Load;
}

/** Chuyến đang chở đơn, chỉ hỏi khi đơn đã có xe và người dùng được xem chuyến. */
const useLoadTrip = (load: Load) => {
  const { data: access } = useCan({ action: "list", resource: "trips" });
  return useTripsForLoad(access?.can === true && load.assignedTruckId ? load.id : null).trip;
};

/** Khách của đơn; không đọc được thì phần liên hệ để trống, không báo lỗi thay cho cả ngăn. */
const useLoadCustomer = ({ customerId }: Load) =>
  useOne<CustomerView>({
    id: customerId,
    queryOptions: { enabled: Boolean(customerId) },
    resource: "customers",
    errorNotification: false,
  }).data?.data;

const useCanEditLoad = () => {
  const { data: access } = useCan({ action: "edit", resource: "loads" });
  return getResourceCapabilities("loads").edit && access?.can === true;
};

/** Câu đầu ngăn. Chỉ nói "đủ thông tin" khi backend đã kiểm tra đơn này. */
const LoadNotice = ({ load }: LoadProps) => {
  const { t } = useTranslation();
  const { hasBlockingGaps, isInfoChecked } = useLoadNextStep(load);
  const alert = loadAlert(load, hasBlockingGaps, useMinuteClock());

  const [type, message] = ((): [AlertProps["type"], string] => {
    if (alert?.kind === "pickupLate" || alert?.kind === "deliveryLate") {
      const { key, values } = shortDuration(alert.minutes);
      return ["error", t(`loadList.notices.${alert.kind}`, { duration: t(`loadList.duration.${key}`, values) })];
    }
    switch (loadNextStep(load, hasBlockingGaps)) {
      case null:
        return ["info", t("loadList.notices.cancelled")];
      case "invoice":
        return ["success", t("loadList.notices.delivered")];
      case "track":
        return ["info", t(load.pickedUpAt ? "loadList.notices.onTheWay" : "loadList.notices.waitingPickup")];
      case "complete":
        return ["warning", t("loadList.notices.missingInfo")];
      case "dispatch":
        if (!load.weightLbs) return ["warning", t("loadList.notices.noWeight")];
        return ["info", t(isInfoChecked ? "loadList.notices.ready" : "loadList.notices.waitingTruck")];
    }
  })();
  return <Alert message={message} showIcon type={type} />;
};

const LoadRoute = ({ load }: LoadProps) => {
  const { t } = useTranslation();
  const { dayTime, distance } = useLoadFormat();
  const shipment = toTmsShipment(load);
  const route = useShipmentRoute(shipment);
  const truck = useOne<TruckResponse>({
    id: load.assignedTruckId ?? "",
    queryOptions: { enabled: Boolean(load.assignedTruckId) && !load.deliveredAt },
    resource: "trucks",
    errorNotification: false,
  }).data?.data;

  const km = distance(load);
  const pickup = load.pickedUpAt
    ? t("loadList.route.pickedUp", { time: dayTime(load.pickedUpAt) })
    : load.requestedPickupDate && t("loadList.route.pickup", { time: dayTime(load.requestedPickupDate) });
  const delivery = load.deliveredAt
    ? t("loadList.route.delivered", { time: dayTime(load.deliveredAt) })
    : load.requestedDeliveryDate && t("loadList.route.delivery", { time: dayTime(load.requestedDeliveryDate) });

  return (
    <>
      <TmsFlowMap
        compact
        dispatchVehicles={truck ? [truck] : []}
        distanceMeters={route.distanceMeters}
        durationSeconds={route.durationSeconds}
        isFallbackStraightLine={route.isFallbackStraightLine}
        isRouteError={route.isError}
        isRouteLoading={route.isLoading}
        routeCoordinates={route.routeCoordinates}
        selectedLoad={shipment}
      />
      <Timeline
        items={[
          {
            children: (
              <TwoLineCell main={placeName(load.originAddressLine1, load.originAddressCity, load.originAddressState) || t("loadList.noPlace")} sub={pickup || t("loadList.noSchedule")} />
            ),
          },
          {
            color: "green",
            children: (
              <TwoLineCell
                main={placeName(load.destinationAddressLine1, load.destinationAddressCity, load.destinationAddressState) || t("loadList.noPlace")}
                sub={[delivery || t("loadList.noSchedule"), km && t("loadList.route.away", { km })].filter(Boolean).join(", ")}
              />
            ),
          },
        ]}
      />
    </>
  );
};

/** Danh sách nhãn và giá trị; dòng không có dữ liệu thì bỏ, trừ khi màn nói rõ là "Chưa có". */
const Facts = ({ rows, title }: { rows: [string, ReactNode][]; title: string }) => (
  <Descriptions
    className="resource-detail-view"
    column={1}
    items={rows.filter(([, value]) => value).map(([label, value]) => ({ key: label, label, children: value }))}
    size="small"
    title={title}
  />
);

const LoadFacts = ({ load }: LoadProps) => {
  const { t } = useTranslation();
  const format = useLoadFormat();
  const trip = useLoadTrip(load);
  const { data: cargo } = useLoadItems(load.id);
  const customer = useLoadCustomer(load);

  const label = (key: string) => t(`loadList.facts.${key}`);
  const missing = <Typography.Text type="danger">{t("loadList.noValue")}</Typography.Text>;
  const pieces = (cargo?.items ?? []).reduce((sum, { quantity }) => sum + quantity, 0);
  const phone = customer?.contactPhone || customer?.phone;
  const truck = [
    trip && <Link key="trip" to={buildTmsUrl("tripShow", { tripId: trip.id })}>{trip.number}</Link>,
    load.assignedTruckNumber,
  ].filter(Boolean);
  const { deliveryCostAmount: fee, deliveryCostCurrency: currency } = load;

  return (
    <>
      <Facts
        rows={[
          [label("pieces"), pieces > 0 && t("loadList.facts.pieceCount", { count: pieces })],
          [label("weight"), format.weight(load) ?? missing],
          [label("volume"), format.volume(load) ?? t("loadList.noValue")],
          [label("type"), format.type(load)],
          [
            label("hazmat"),
            load.isHazmat
              ? [t("loadList.facts.hazmatYes"), load.hazmatClass, load.unNumber].filter(Boolean).join(", ")
              : t("loadList.facts.hazmatNo"),
          ],
        ]}
        title={label("cargo")}
      />
      <Facts
        rows={[
          [
            label("customer"),
            <Link key="customer" to={routes.resources.customers.show.replace(":id", encodeURIComponent(load.customerId))}>
              {load.customerName ?? customer?.name ?? load.customerId}
            </Link>,
          ],
          [
            label("contact"),
            (customer?.contactName || phone) && (
              <span>
                {customer?.contactName}
                {customer?.contactName && phone ? ", " : null}
                {phone ? <Typography.Link href={telHref(phone)}>{phone}</Typography.Link> : null}
              </span>
            ),
          ],
          [label("reference"), load.externalBrokerReference],
          [label("source"), format.source(load)],
          [label("dispatcher"), load.assignedDispatcherName ?? t("loadList.noValue")],
          [
            label("trip"),
            truck.length > 0 ? (
              <span>
                {truck[0]}
                {truck[1] ? <>, {truck[1]}</> : null}
              </span>
            ) : (
              t("loadList.noValue")
            ),
          ],
          [label("fee"), fee ? format.money(fee, currency || "VND") : t("loadList.noValue")],
        ]}
        title={label("people")}
      />
    </>
  );
};

interface EditableLoadProps extends LoadProps {
  form: FormInstance;
  info: LoadMissingInfoState;
}

const LoadMissing = ({ form, info, load }: EditableLoadProps) => {
  const customer = useLoadCustomer(load);
  const canEdit = useCanEditLoad();
  return (
    <LoadMissingInfo
      canEdit={canEdit}
      contact={{ name: customer?.contactName, phone: customer?.contactPhone || customer?.phone }}
      form={form}
      info={info}
      load={load}
    />
  );
};

const LoadFooter = ({ form, info, load }: EditableLoadProps) => {
  const { t } = useTranslation();
  const canEdit = useCanEditLoad();
  const typed: Record<string, unknown> = Form.useWatch([], form) ?? {};
  const isTyped = Object.values(typed).some((value) => value !== undefined && value !== null && value !== "");
  // Còn mục chặn nhập được tại chỗ thì nút chính là lưu; đã nhập gì cũng vậy, để không ai bỏ quên.
  const isSaveStep = canEdit && info.canSaveInline && (isTyped || info.cards.some(({ fields, isBlocking }) => isBlocking && fields.length > 0));
  const trip = useLoadTrip(load);
  const { next } = useLoadNextStep(load);
  // Đang chạy mà biết chắc chuyến nào thì mở thẳng chuyến đó, không thì mở bản đồ xe.
  const to = next?.step === "track" && trip ? buildTmsUrl("tripShow", { tripId: trip.id }) : next?.to;

  return (
    <>
      <LinkButton to={loadShowPath(load.id)}>{t("crud.openFullPage")}</LinkButton>
      {isSaveStep ? (
        <Button disabled={!isTyped} loading={info.isSaving} onClick={() => form.submit()} type="primary">
          {t("loadList.missing.save")}
        </Button>
      ) : next && to ? (
        <LinkButton to={to} type="primary">{t(`loadList.mainActions.${next.step}`)}</LinkButton>
      ) : null}
    </>
  );
};

const LoadTags = ({ load }: LoadProps) => (
  <LoadStatusTags hasBlockingGaps={useLoadNextStep(load).hasBlockingGaps} load={load} />
);

interface LoadQuickViewProps {
  /** Đơn đang xem; bỏ trống là ngăn đóng. */
  id?: string;
  onClose: () => void;
}

export const LoadQuickView = ({ id, onClose }: LoadQuickViewProps) => {
  const { t } = useTranslation();
  const { isForbidden, query, record } = useQuickViewRecord<Load>("loads", id);
  const { error } = query;
  const [form] = Form.useForm();
  const info = useLoadMissingInfo(record);

  return (
    <QuickViewDrawer
      footer={record ? <LoadFooter form={form} info={info} load={record} /> : null}
      onClose={onClose}
      open={Boolean(id)}
      tag={record ? <LoadTags load={record} /> : null}
      title={record ? t("loadList.quickViewTitle", { number: record.number }) : t("loadList.quickViewLoading")}
    >
      {isForbidden ? (
        <ForbiddenState />
      ) : (
        <AsyncStateView
          errorDescription={
            error instanceof ApiHttpError
              ? resolveApiErrorMessage(error.code, error.params, error.message, t)
              : undefined
          }
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
          state={resolveAsyncState<Load>({
            data: record,
            error,
            isEmpty: () => false,
            isLoading: query.isLoading,
          })}
        >
          {(load) => (
            <Flex gap={24} vertical>
              <LoadNotice load={load} />
              <LoadMissing form={form} info={info} load={load} />
              <LoadRoute load={load} />
              <LoadFacts load={load} />
            </Flex>
          )}
        </AsyncStateView>
      )}
    </QuickViewDrawer>
  );
};

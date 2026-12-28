/**
 * Ngăn xem nhanh của đơn hàng: tình trạng, tuyến, hàng hóa, khách, và đúng một nút cho bước tiếp theo.
 * Phần nào người dùng không có quyền đọc (chuyến xe) thì bỏ qua, không gọi API.
 */
import { useCan } from "@refinedev/core";
import { Alert, Button, Descriptions, Flex, Form, Typography, type FormInstance } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { LoadMissingInfo } from "@/components/loads/LoadMissingInfo";
import { LoadRoute } from "@/components/loads/LoadRoute";
import { LoadStatusTags } from "@/components/loads/LoadStatusTags";
import { useCanEditLoad } from "@/components/loads/useCanEditLoad";
import { AsyncStateView } from "@/components/ui/AsyncState";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { loadShowPath, routes } from "@/constants/routes";
import { useLoadCustomer } from "@/hooks/loads/useLoadCustomer";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { useLoadItems } from "@/hooks/loads/useLoadItems";
import { useLoadMissingInfo, type LoadMissingInfoState } from "@/hooks/loads/useLoadMissingInfo";
import { useLoadNextStep } from "@/hooks/loads/useLoadNextStep";
import { useLoadNotice } from "@/hooks/loads/useLoadNotice";
import { useTripsForLoad } from "@/hooks/tms-flow/useTripsForLoad";
import { useQuickViewRecord } from "@/hooks/crud/useQuickViewRecord";
import { ApiHttpError } from "@/lib/httpError";
import type { Load } from "@/types/loads/load.types";
import { telHref } from "@/utils/formatters/phone";
import { resolveAsyncState } from "@/utils/http/asyncStateModel";
import { resolveApiErrorMessage } from "@/utils/http/errorMessages";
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

const LoadNotice = ({ load }: LoadProps) => <Alert showIcon {...useLoadNotice(load)} />;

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
              {load.customerName ?? customer.name ?? load.customerId}
            </Link>,
          ],
          [
            label("contact"),
            (customer.contactName || customer.phone) && (
              <span>
                {customer.contactName}
                {customer.contactName && customer.phone ? ", " : null}
                {customer.phone ? <Typography.Link href={telHref(customer.phone)}>{customer.phone}</Typography.Link> : null}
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
              <LoadMissingInfo form={form} info={info} load={load} />
              <LoadRoute load={load} shipment={toTmsShipment(load)} truckId={load.deliveredAt ? null : load.assignedTruckId} />
              <LoadFacts load={load} />
            </Flex>
          )}
        </AsyncStateView>
      )}
    </QuickViewDrawer>
  );
};

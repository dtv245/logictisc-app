/** Ngăn xem nhanh một khách: hóa đơn quá hạn, thông tin, liên hệ và đơn đang chạy. */
import { useCan } from "@refinedev/core";
import { Flex, Typography } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { ResourceDeleteButton } from "@/components/crud/ResourceDeleteButton";
import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import {
  CustomerBilling,
  CustomerContact,
  CustomerInfo,
  CustomerOverdueAlert,
} from "@/components/customers/CustomerSections";
import { AsyncStateView } from "@/components/ui/AsyncState";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { StatusTag } from "@/components/ui/StatusTag";
import { TagRows } from "@/components/ui/TagRows";
import { loadShowPath, recordPath, routes } from "@/constants/routes";
import { useCustomerActivity } from "@/hooks/customers/useCustomerActivity";
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import { useQuickViewRecord } from "@/hooks/crud/useQuickViewRecord";
import type { Customer } from "@/types/customers/customer.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { resolveAsyncState } from "@/utils/http/asyncStateModel";
import { loadDay } from "@/utils/customers/customerActivity";
import { customerStatusLabel } from "@/utils/customers/customerDisplay";
import { placeName } from "@/utils/loads/loadListRow";
import { loadStatusLabel } from "@/utils/loads/loadStatusLabel";
import { statusTone } from "@/utils/status/statusTone";

const SHOWN_LOADS = 5;

const Content = ({ customer }: { customer: Customer }) => {
  const { t } = useTranslation();
  const { instantDay } = useCustomerFormat();
  const activity = useCustomerActivity(customer);
  const { loads, summary } = activity;
  return (
    <Flex gap={24} vertical>
      <CustomerOverdueAlert activity={activity} customer={customer} />
      <CustomerInfo customer={customer} title={t("customers.info.title")} />
      <CustomerContact customer={customer} title={t("customers.info.contact")} />
      <CustomerBilling customer={customer} title={t("customers.info.billing")} />
      {loads.canList && !loads.isLoading && !loads.error ? (
        <section>
          <Typography.Title level={5}>{t("customers.running.title")}</Typography.Title>
          {summary.running.length === 0 ? (
            <Typography.Text type="secondary">{t("customers.running.empty")}</Typography.Text>
          ) : (
            <TagRows
              rows={summary.running.slice(0, SHOWN_LOADS).map((load) => ({
                key: load.id,
                main: <Link to={loadShowPath(load.id)}>{load.number}</Link>,
                sub: [
                  t("customers.route", {
                    from: placeName(load.originAddressCity) || t("loadList.noPlace"),
                    to: placeName(load.destinationAddressCity) || t("loadList.noPlace"),
                  }),
                  instantDay(loadDay(load)),
                ].filter(Boolean).join(", "),
                tag: <StatusTag label={loadStatusLabel(load.status, t)} tone={statusTone(load.status, "loads")} />,
              }))}
            />
          )}
        </section>
      ) : null}
    </Flex>
  );
};

interface CustomerQuickViewProps {
  /** Khách đang xem; bỏ trống là ngăn đóng. */
  id?: string;
  onClose: () => void;
}

export const CustomerQuickView = ({ id, onClose }: CustomerQuickViewProps) => {
  const { t } = useTranslation();
  const { isForbidden, query, record: customer, shownId } = useQuickViewRecord<Customer>("customers", id);
  const capabilities = getResourceCapabilities("customers");
  const canEdit = useCan({ action: "edit", resource: "customers" }).data?.can === true && capabilities.edit;

  return (
    <QuickViewDrawer
      footer={
        customer && shownId ? (
          <>
            {capabilities.delete ? (
              <ResourceDeleteButton
                icon={null}
                onSuccess={onClose}
                record={customer}
                resource="customers"
                style={{ marginInlineEnd: "auto" }}
              />
            ) : null}
            {canEdit ? (
              <LinkButton to={recordPath(routes.resources.customers.edit, shownId)}>{t("customers.edit")}</LinkButton>
            ) : null}
            <LinkButton to={recordPath(routes.resources.customers.show, shownId)} type="primary">{t("customers.open")}</LinkButton>
          </>
        ) : null
      }
      onClose={onClose}
      open={Boolean(id)}
      tag={customer ? <StatusTag label={customerStatusLabel(customer.status, t)} tone={statusTone(customer.status)} /> : null}
      title={customer ? customer.name : t("customers.info.title")}
    >
      {isForbidden ? (
        <ForbiddenState />
      ) : (
        <AsyncStateView
          errorDescription={query.error ? apiErrorText(query.error, t, t("crud.loadError")) : undefined}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
          state={resolveAsyncState<Customer>({
            data: customer,
            error: query.error,
            isEmpty: () => false,
            isLoading: query.isLoading,
          })}
        >
          {(loaded) => <Content customer={loaded} />}
        </AsyncStateView>
      )}
    </QuickViewDrawer>
  );
};

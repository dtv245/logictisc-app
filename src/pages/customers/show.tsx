/** Trang một khách: việc đang chạy, còn nợ bao nhiêu, cách tính tiền; đủ để trả lời trong một cuộc gọi. */
import { useCan, useShow } from "@refinedev/core";
import { Card, Col, Flex, Row, Skeleton } from "antd";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";

import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { CustomerInvoicesCard, CustomerLoadsCard, CustomerPlacesCard } from "@/components/customers/CustomerActivityCards";
import {
  CustomerBilling,
  CustomerContact,
  CustomerInfo,
  CustomerOverdueAlert,
} from "@/components/customers/CustomerSections";
import { CustomerStats } from "@/components/customers/CustomerStats";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusTag } from "@/components/ui/StatusTag";
import { recordPath, routes } from "@/constants/routes";
import { useCustomerActivity } from "@/hooks/customers/useCustomerActivity";
import { ApiHttpError } from "@/lib/httpError";
import type { ApiError } from "@/types/api.types";
import type { Customer } from "@/types/customers/customer.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { customerStatusLabel } from "@/utils/customers/customerDisplay";
import { drawerLocationState } from "@/utils/router/backgroundLocation";
import { statusTone } from "@/utils/status/statusTone";

const useCanCreate = (resource: "invoices" | "loads") =>
  useCan({ action: "create", resource }).data?.can === true && getResourceCapabilities(resource).create;

export const CustomerShow = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();
  const { queryResult } = useShow<Customer, ApiError>({ ...(id ? { id } : {}), resource: "customers" });
  const { error } = queryResult;
  const customer = queryResult.data?.data;
  const activity = useCustomerActivity(customer);
  const canEdit = useCan({ action: "edit", resource: "customers" }).data?.can === true && getResourceCapabilities("customers").edit;
  const canCreateLoad = useCanCreate("loads");
  const canCreateInvoice = useCanCreate("invoices");

  if (error instanceof ApiHttpError && error.statusCode === 403) return <ForbiddenState />;
  if (queryResult.isError) {
    return (
      <QueryErrorState
        description={apiErrorText(error, t, t("crud.loadError"))}
        onRetry={() => void queryResult.refetch()}
        retrying={queryResult.isFetching}
      />
    );
  }
  if (!customer) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  }

  const { customers, invoices, loads } = routes.resources;
  const forCustomer = `?${new URLSearchParams({ customerId: customer.id })}`;
  return (
    <div className="resource-list-page" data-testid="customer-show-page">
      <PageHeader
        breadcrumb={[<Link key="customers" to={customers.list}>{t("navigation.items.customers")}</Link>, customer.name]}
        extra={
          canCreateInvoice ? (
            <LinkButton to={`${invoices.create}${forCustomer}`}>{t("customers.createInvoice")}</LinkButton>
          ) : null
        }
        onBack={() => navigate(customers.list)}
        primary={
          canCreateLoad ? (
            <LinkButton
              icon={<Plus aria-hidden size={16} />}
              state={drawerLocationState(location)}
              to={`${loads.create}${forCustomer}`}
              type="primary"
            >
              {t("customers.createLoad")}
            </LinkButton>
          ) : null
        }
        summary={customer.code ? t("customers.codeValue", { value: customer.code }) : undefined}
        tag={<StatusTag label={customerStatusLabel(customer.status, t)} tone={statusTone(customer.status)} />}
        title={customer.name}
      />
      <CustomerOverdueAlert activity={activity} customer={customer} />
      <CustomerStats activity={activity} />
      <Row gutter={[16, 16]}>
        <Col lg={16} xs={24}>
          <Flex gap={16} vertical>
            {activity.loads.canList ? <CustomerLoadsCard activity={activity} customerId={customer.id} /> : null}
            {activity.invoices.canList ? <CustomerInvoicesCard activity={activity} customerId={customer.id} /> : null}
          </Flex>
        </Col>
        <Col lg={8} xs={24}>
          <Flex gap={16} vertical>
            <Card
              extra={canEdit ? <Link to={recordPath(customers.edit, customer.id)}>{t("actions.edit")}</Link> : null}
              title={t("customers.info.title")}
            >
              <CustomerInfo customer={customer} />
            </Card>
            <Card title={t("customers.info.contact")}>
              <CustomerContact customer={customer} />
            </Card>
            <Card title={t("customers.info.billing")}>
              <CustomerBilling customer={customer} />
            </Card>
            <CustomerPlacesCard activity={activity} />
          </Flex>
        </Col>
      </Row>
    </div>
  );
};

/** Các ô của danh sách khách hàng. */
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { recordPath, routes } from "@/constants/routes";
import type { Customer } from "@/types/customers/customer.types";
import { customerPhone } from "@/utils/customers/customerDisplay";

interface CustomerCellProps {
  customer: Customer;
}

const EMPTY = <span className="table-cell-empty">—</span>;

export const CustomerNameCell = ({ customer }: CustomerCellProps) => (
  <TwoLineCell
    main={
      <Link className="table-number-link" to={recordPath(routes.resources.customers.show, customer.id)}>
        {customer.name}
      </Link>
    }
    sub={customer.code}
  />
);

export const CustomerContactCell = ({ customer }: CustomerCellProps) => {
  const phone = customerPhone(customer);
  const name = customer.contactName?.trim();
  if (!name && !phone) return EMPTY;
  return <TwoLineCell main={name || phone} sub={name ? phone : undefined} />;
};

export const CustomerTaxCell = ({ customer }: CustomerCellProps) => {
  const { t } = useTranslation();
  const taxId = customer.taxId?.trim();
  if (!customer.email && !taxId) return EMPTY;
  return <TwoLineCell main={customer.email || "—"} sub={taxId ? t("customers.taxIdValue", { value: taxId }) : undefined} />;
};

export const CustomerTermsCell = ({ customer: { paymentTermsDays } }: CustomerCellProps) => {
  const { t } = useTranslation();
  return paymentTermsDays == null ? EMPTY : <>{t("customers.days", { count: paymentTermsDays })}</>;
};

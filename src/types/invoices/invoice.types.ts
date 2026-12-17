import type { Money } from "@/types/common.types";
import type { Customer } from "@/types/customers/customer.types";
import type { Employee } from "@/types/employees/employee.types";
import type { Load } from "@/types/loads/load.types";
import type { InvoiceResponse, InvoiceLineItemType } from "@/types/invoices/invoice.dto";

export type Invoice = InvoiceResponse & {
  balance?: number | null;
  openBalance?: number | null;
};

export interface InvoiceLineItem {
  id: string;
  invoiceId: string;
  description: string;
  type: InvoiceLineItemType;
  quantity: number;
  order: number;
  notes?: string | null;
  taxRatePercent: number;
  taxAmount: number;
  taxCode?: string | null;
  amount: Money;
}

export interface InvoiceWithRelations extends Invoice {
  lineItems?: InvoiceLineItem[];
  load?: Load | null;
  customer?: Customer | null;
  employee?: Employee | null;
}

/**
 * Immutable line projection returned by `GET /api/invoices/{id}/lines`.
 * Rated provenance columns are null for legacy invoices.
 */
export interface InvoiceLineDetail {
  id: string;
  invoiceId: string;
  description: string;
  type: string;
  quantity?: number | null;
  order: number;
  notes?: string | null;
  taxRatePercent?: number | null;
  taxAmount: number;
  taxCode?: string | null;
  amountAmount: number;
  amountCurrency: string;
  ratingSourceId?: string | null;
  creditedLineId?: string | null;
  creditedQuantity?: number | null;
}

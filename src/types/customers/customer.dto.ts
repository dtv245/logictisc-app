/** Flat CustomerView projection from the verified handoff; UI presentation does not add wire fields. */
export interface CustomerResponse {
  addressCity?: string | null;
  addressCountry?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  addressState?: string | null;
  addressZipCode?: string | null;
  email?: string | null;
  id: string;
  isVatExempt: boolean;
  name: string;
  notes?: string | null;
  phone?: string | null;
  /** Số ngày được nợ kể từ ngày phát hành hóa đơn; null = chưa thỏa thuận. */
  paymentTermsDays?: number | null;
  /** Mã tiền tệ mặc định (ISO 4217, 3 chữ cái). */
  defaultCurrency?: string | null;
  /** ISO timestamp returned by the CustomerView API when available. */
  createdAt?: string | null;
  status: string;
  taxId?: string | null;
  /** Mã khách hàng nội bộ (in hoa, duy nhất trong tenant). */
  code?: string | null;
  /** Người liên hệ phía khách hàng. */
  contactName?: string | null;
  contactPhone?: string | null;
}

/** Trường bổ sung của CustomerView/CreateCustomerRequest (V68) chưa có trong handoff đã sinh. */
export interface CustomerContactFields {
  code?: string | null;
  contactName?: string | null;
  contactPhone?: string | null;
}

export type ApiCustomerStatus = string;
import type { CreateCustomerRequest as GeneratedCreateCustomerRequest } from "@/types/handoff.generated";
export type CreateCustomerRequest = GeneratedCreateCustomerRequest & CustomerContactFields;
// Customer PUT is a full request, not Partial/PATCH.
export type UpdateCustomerRequest = CreateCustomerRequest;

/**
 * Chứa các kiểu dữ liệu của module khách hàng và tài khoản khách hàng.
 */

import type { CustomerResponse } from "@/types/customers/customer.dto";
import type { AuditableEntity } from "@/types/common.types";

export type CustomerStatus = string;

/** 
 * [DOMAIN MODEL] 
 * Khách hàng thuê dịch vụ vận tải của tenant. Dùng chủ yếu cho React Components, Refine Hooks và UI Table.
 */
export type Customer = CustomerResponse;

/** 
 * [DOMAIN MODEL] 
 * Liên kết một người dùng hệ thống với khách hàng. 
 */
export interface CustomerUser extends AuditableEntity {
  id: string;
  userId: string;
  customerId: string;
  email: string;
  isActive: boolean;
  lastLoginAt?: string | null;
  displayName?: string | null;
}


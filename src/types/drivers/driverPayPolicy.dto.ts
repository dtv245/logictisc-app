/**
 * DTOs and contracts for Driver Pay Policies (Phase 4).
 * Aligned with Spring Boot backend: DriverPayPolicyController, DriverPayPolicyView, DriverPayPolicyRequest.
 */

import type { MILEAGE_BASES, PAY_METHODS, REVENUE_BASES } from "@/constants/driverPayPolicy";

export type PayMethod = (typeof PAY_METHODS)[number];

export type MileageBasis = (typeof MILEAGE_BASES)[number];

export type RevenueBasis = (typeof REVENUE_BASES)[number];

export interface DriverPayPolicyView {
  id: string;
  policyCode: string;
  name: string;
  driverId: string | null;
  payMethod: PayMethod;
  perMileRate: number | null;
  perLoadRate: number | null;
  hourlyRate: number | null;
  dailyRate: number | null;
  flatRate: number | null;
  /** Ratio between 0.0 and 1.0 (e.g. 0.25 for 25%) */
  revenuePercentage: number | null;
  mileageBasis: MileageBasis | null;
  revenueBasis: RevenueBasis | null;
  detentionRate: number | null;
  detentionFreeMinutes: number | null;
  detentionBlockMinutes: number | null;
  layoverRate: number | null;
  stopPayRate: number | null;
  currency: string;
  /** ISODate format YYYY-MM-DD */
  effectiveFrom: string;
  /** ISODate format YYYY-MM-DD */
  effectiveTo: string | null;
  policyVersion: number;
  active: boolean;
}

export interface DriverPayPolicyRequest {
  policyCode: string;
  name: string;
  driverId?: string | null;
  payMethod: PayMethod;
  perMileRate?: number | null;
  perLoadRate?: number | null;
  hourlyRate?: number | null;
  dailyRate?: number | null;
  flatRate?: number | null;
  /** Ratio between 0.0 and 1.0 */
  revenuePercentage?: number | null;
  mileageBasis?: string | null;
  revenueBasis?: string | null;
  detentionRate?: number | null;
  detentionFreeMinutes?: number | null;
  detentionBlockMinutes?: number | null;
  layoverRate?: number | null;
  stopPayRate?: number | null;
  currency: string;
  /** Date-only string YYYY-MM-DD */
  effectiveFrom: string;
  /** Date-only string YYYY-MM-DD */
  effectiveTo?: string | null;
}

/** Giá trị trên form: phần trăm nhập 0–100, đơn giá quãng đường nhập theo km. */
export interface DriverPayPolicyFormValues {
  policyCode: string;
  name: string;
  isDefaultScope: boolean;
  driverId?: string | null;
  payMethod: PayMethod;
  /** Tiền trên một km; backend lưu `perMileRate` trên một dặm. */
  perKmRate?: number | null;
  perLoadRate?: number | null;
  hourlyRate?: number | null;
  dailyRate?: number | null;
  flatRate?: number | null;
  /** Nhập 25 cho 25%. */
  revenuePercentageInput?: number | null;
  mileageBasis?: MileageBasis | null;
  revenueBasis?: RevenueBasis | null;
  detentionRate?: number | null;
  detentionFreeMinutes?: number | null;
  detentionBlockMinutes?: number | null;
  layoverRate?: number | null;
  stopPayRate?: number | null;
  currency: string;
  /** Ngày `YYYY-MM-DD`. */
  effectiveFrom?: string;
  /** Ngày `YYYY-MM-DD`. */
  effectiveTo?: string | null;
}

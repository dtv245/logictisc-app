/** Generated transport catalog: 497 schemas. Run scripts/generate-handoff-types.py; do not edit.
 * Required/optional follow OAS; optional alone does not prove response non-nullability.
 * Semantic notes apply to CurrentUserResponse and metadata clears; runtime validators remain separate. */
export type AcceptRequest = { "idempotencyKey": string; "expectedInputFingerprint": string; };
export type Accepted = { "id"?: string; "runId"?: string; "candidateId"?: string; "loadId"?: string; "tripId"?: string; "driverId"?: string; "truckId"?: string; "driverAssignmentId"?: string; "originalInputFingerprint"?: string; "revalidationSnapshot"?: Explanation; "acceptedBy"?: string; "acceptedAt"?: string; };
export type AcceptedRatingSnapshot = { "snapshotId"?: string; "calculation"?: RatingPreview; "acceptedBy"?: string; "acceptedAt"?: string; "supersedesSnapshotId"?: string; "reasonCode"?: string; "reason"?: string; "idempotencyKey"?: string; "commandHash"?: string; };
export type AccessorialChargeView = { "id"?: string; "loadId"?: string; "tripId"?: string; "tripStopId"?: string; "type"?: string; "status"?: string; "quantity"?: number; "unit"?: string; "rate"?: number; "freeQuantity"?: number; "customerAmount"?: number; "companyCostAmount"?: number; "driverPayAmount"?: number; "currency"?: string; "occurredAt"?: string; "approvedAt"?: string; "approvedBy"?: string; "documentId"?: string; "note"?: string; "version"?: number; };
export type Adjustment = { "idempotencyKey": string; "affectedDocumentId": string; "reasonCode": string; "reason": string; };
export type AgingBucket = { "id"?: string; "amount"?: MetricDto; "shareOfOutstanding"?: MetricDto; "invoiceCount"?: number; };
export type AiDispatchDecision = { "id"?: string; "session"?: AiDispatchSession; "tenantId"?: string; "type"?: string; "status"?: string; "reasoning"?: string; "toolName"?: string; "toolInput"?: string; "toolOutput"?: string; "loadId"?: string; "truckId"?: string; "tripId"?: string; "createdAt"?: string; "executedAt"?: string; "version"?: number; "expiresAt"?: string; "approvedByUserId"?: string; "rejectionReason"?: string; };
export type AiDispatchSession = { "createdAt"?: string; "createdBy"?: string; "lastModifiedAt"?: string; "lastModifiedBy"?: string; "id"?: string; "number"?: number; "mode"?: string; "status"?: string; "tenantId"?: string; "triggeredByUserId"?: string; "startedAt"?: string; "completedAt"?: string; "instructions"?: string; "inputTokensUsed"?: number; "outputTokensUsed"?: number; "cacheReadTokens"?: number; "cacheCreationTokens"?: number; "estimatedCostUsd"?: number; "modelUsed"?: string; "decisionCount"?: number; "summary"?: string; "errorMessage"?: string; "requestCost"?: number; "isOverage"?: boolean; "decisions"?: Array<AiDispatchDecision>; };
export type AiGapView = { "id"?: string; "loadId"?: string; "ruleCode"?: string; "fieldName"?: string; "severity"?: string; "status"?: string; "questionTemplate"?: string; "questionNatural"?: string; "proposedValue"?: string; "askCount"?: number; "maxAsks"?: number; "lastAskedAt"?: string; "resolvedAt"?: string; "dismissedAt"?: string; "dismissReason"?: string; "createdAt"?: string; };
export type AnswerRequest = { "value"?: string; "confirmProposed"?: boolean; "notes"?: string; };
export type ApiError = { "field"?: string | null; "code"?: string; "message"?: string; "params"?: Record<string, unknown>; };
export type ApiProblemResponse = { "type": string; "title": string; "status": number; "detail": string; "instance": string; "success": "false"; "code": string; "message": string; "data": null; "errors": Array<ApiError>; "meta": ResponseMeta; "params": Record<string, unknown>; };
export type ApiResponseAccepted = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Accepted; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseAcceptedRatingSnapshot = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: AcceptedRatingSnapshot; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseAccessorialChargeView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: AccessorialChargeView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseAiGapView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: AiGapView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseApprovalResult = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: ApprovalResult; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseAttendanceAdjustmentView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: AttendanceAdjustmentView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseAttendanceShiftView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: AttendanceShiftView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseAttendanceSummaryView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: AttendanceSummaryView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseBackfill = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Backfill; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseBillingInvoice = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: BillingInvoice; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseCaptured = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Captured; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseCheckResult = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: CheckResult; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseConfigView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: ConfigView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseContractMileageEvidence = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: ContractMileageEvidence; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseCostBreakdownReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: CostBreakdownReport; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseCurrentUserResponse = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: CurrentUserResponse; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseCustomerBalanceReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: CustomerBalanceReport; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseCustomerConcentrationReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: CustomerConcentrationReport; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseCustomerView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: CustomerView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDeliveryDelayReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DeliveryDelayReport; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDetentionCalculationResult = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DetentionCalculationResult; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDocumentView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DocumentView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverAccidentView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverAccidentView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverAttendanceTimelineView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverAttendanceTimelineView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverBankAccountSensitiveView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverBankAccountSensitiveView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverBankAccountView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverBankAccountView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverCertificationView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverCertificationView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverDependentSensitiveView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverDependentSensitiveView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverDependentView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverDependentView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverEmergencyContactView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverEmergencyContactView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverHealthCheckView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverHealthCheckView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverInsuranceSensitiveView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverInsuranceSensitiveView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverInsuranceView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverInsuranceView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverLicenseSensitiveView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverLicenseSensitiveView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverLicenseView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverLicenseView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverOperationalStatusView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverOperationalStatusView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverPayPolicyView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverPayPolicyView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverProfileSensitiveView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverProfileSensitiveView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverProfileSummaryView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverProfileSummaryView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverProfileView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverProfileView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverRankingReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverRankingReport; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverSettlementView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverSettlementView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseDriverViolationView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: DriverViolationView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseEmployeeView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: EmployeeView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseEmploymentContractView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: EmploymentContractView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseEvent = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Event; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseExceptionSummaryReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: ExceptionSummaryReport; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseExecutiveSummaryReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: ExecutiveSummaryReport; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseExpenseSummaryReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: ExpenseSummaryReport; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseFeaturesView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: FeaturesView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseFuelReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: FuelReport; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseIdentity = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Identity; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseImpact = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Impact; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseInspectionView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: InspectionView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseInteger = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: number; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseInvoiceView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: InvoiceView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseKnownOperatingCpmReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: KnownOperatingCpmReport; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseLarkBaseRecord = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: LarkBaseRecord; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseLarkLoginResult = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: LarkLoginResult; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseLarkSyncView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: LarkSyncView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListAccessorialChargeView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<AccessorialChargeView>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListDriverPayPolicyView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<DriverPayPolicyView>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListDriverSettlementView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<DriverSettlementView>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListInvoiceLineView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<InvoiceLineView>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListLaneProfitabilityReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<LaneProfitabilityReport>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListLarkBaseRecord = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<LarkBaseRecord>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListLarkSyncView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<LarkSyncView>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListLoadExceptionView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<LoadExceptionView>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListLoadFinancialSummary = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<LoadFinancialSummary>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListLoadStatusView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<LoadStatusView>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListPayPeriod = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<PayPeriod>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListPolicy = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<Policy>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListShipmentCostView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<ShipmentCostView>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListSuggestion = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<Suggestion>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListTaxAssessment = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<TaxAssessment>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListTripDriverAssignmentView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<TripDriverAssignmentView>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListTripStopView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<TripStopView>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseListTruckProfitabilityReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Array<TruckProfitabilityReport>; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseLoadEtaView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: LoadEtaView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseLoadExceptionView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: LoadExceptionView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseLoadItemsView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: LoadItemsView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseLoadProfitabilityReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: LoadProfitabilityReport; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseLoadRevenueSummary = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: LoadRevenueSummary; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseLoadStatusView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: LoadStatusView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseLoadTimelineResponse = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: LoadTimelineResponse; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseLoadView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: LoadView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseMaintenanceSummaryReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: MaintenanceSummaryReport; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseMapStringListString = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: { [key: string]: Array<string>; }; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseMapStringString = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: { [key: string]: string; }; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseMileage = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Mileage; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseMonthlyFinancialSummary = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: MonthlyFinancialSummary; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseNotificationView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: NotificationView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseOtdReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: OtdReport; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseOutcome = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Outcome; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseAiDispatchSession = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseAiDispatchSession; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseAttendanceAdjustmentView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseAttendanceAdjustmentView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseContainerView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseContainerView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseCustomerView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseCustomerView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseDocumentView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseDocumentView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseDriverAccidentView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseDriverAccidentView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseDriverAttendanceOverviewRowView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseDriverAttendanceOverviewRowView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseDriverBankAccountView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseDriverBankAccountView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseDriverCertificationView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseDriverCertificationView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseDriverDependentView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseDriverDependentView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseDriverEmergencyContactView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseDriverEmergencyContactView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseDriverExpiringItemView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseDriverExpiringItemView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseDriverHealthCheckView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseDriverHealthCheckView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseDriverInsuranceView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseDriverInsuranceView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseDriverLicenseView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseDriverLicenseView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseDriverViolationView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseDriverViolationView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseEmployeeView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseEmployeeView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseEmploymentContractView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseEmploymentContractView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseInspectionView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseInspectionView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseInvoiceView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseInvoiceView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseLoadOperationalRiskView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseLoadOperationalRiskView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseLoadView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseLoadView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseNotificationView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseNotificationView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponsePaymentView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponsePaymentView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseRoleView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseRoleView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseRunAuditView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseRunAuditView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseTerminalView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseTerminalView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseTripView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseTripView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePagedResponseTruckView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PagedResponseTruckView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePayPeriod = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PayPeriod; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePaymentView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PaymentView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePolicy = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Policy; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponsePublishedPolicy = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: PublishedPolicy; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseRateRule = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: RateRule; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseRatingContract = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: RatingContract; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseRatingPreview = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: RatingPreview; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseRatingQuote = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: RatingQuote; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseReceivablesAgingReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: ReceivablesAgingReport; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Report; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseRerunResult = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: RerunResult; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseRoleView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: RoleView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseRoutePreviewView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: RoutePreviewView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseRunResult = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: RunResult; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseSessionDetail = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: SessionDetail; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseShipmentCostView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: ShipmentCostView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseSuggestion = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Suggestion; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseSummary = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: Summary; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseTaxAssessment = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: TaxAssessment; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseTerminalView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: TerminalView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseTransitTimeReport = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: TransitTimeReport; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseTripDriverAssignmentView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: TripDriverAssignmentView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseTripEtaView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: TripEtaView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseTripStopPlanView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: TripStopPlanView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseTripStopView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: TripStopView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseTripView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: TripView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseTruckView = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: TruckView; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApiResponseVoid = { "success"?: boolean; "code"?: string; "message"?: string; "data"?: unknown; "errors"?: Array<ApiError>; "meta"?: ResponseMeta; "params"?: Record<string, unknown> | null; };
export type ApprovalResult = { "expenseId"?: string; "status"?: string; "approvedAt"?: string; "approvedBy"?: string; "shipmentCostId"?: string; };
export type ApproveAdjustmentRequest = { "reviewNote"?: string; };
export type ApproveRequest = { "notes"?: string; };
export type Assessment = { "ruleSetCode"?: string; "ruleSetVersion"?: string; "simulatedRoutePlanReference"?: string; "simulatedRoutePlanVersion"?: string; "driveFeasible"?: boolean; "dutyFeasible"?: boolean; "breakFeasible"?: boolean; "cycleFeasible"?: boolean; "serviceFeasible"?: boolean; "nextAvailableFeasible"?: boolean; "minimumHosHeadroomRatio"?: number; };
export type AssignDriverRequest = { "driverId": string; "assignmentType"?: string; "effectiveFrom"?: string; "plannedMiles"?: number; };
export type AttachLoadToTripRequest = { "loadId": string; "pickupAppointmentStart"?: string; "pickupAppointmentEnd"?: string; "deliveryAppointmentStart"?: string; "deliveryAppointmentEnd"?: string; "expectedVersion": number; };
export type AttendanceAdjustmentView = { "id"?: string; "shiftId"?: string; "driverId"?: string; "driverName"?: string; "shiftWorkDate"?: string; "requestType"?: string; "status"?: string; "previousCheckInAt"?: string; "previousCheckOutAt"?: string; "previousBreakMinutes"?: number; "requestedCheckInAt"?: string; "requestedCheckOutAt"?: string; "requestedBreakMinutes"?: number; "reason"?: string; "requestedBy"?: string; "requestedAt"?: string; "reviewedBy"?: string; "reviewedAt"?: string; "reviewNote"?: string; "createdAt"?: string; };
export type AttendanceBreakView = { "id"?: string; "breakType"?: string; "startedAt"?: string; "endedAt"?: string; "durationMinutes"?: number; "latitude"?: number; "longitude"?: number; "note"?: string; "open"?: boolean; };
export type AttendanceShiftView = { "id"?: string; "driverId"?: string; "workDate"?: string; "status"?: string; "source"?: string; "checkInAt"?: string; "checkInLatitude"?: number; "checkInLongitude"?: number; "checkInLocation"?: string; "checkInNote"?: string; "checkOutAt"?: string; "checkOutLatitude"?: number; "checkOutLongitude"?: number; "checkOutLocation"?: string; "checkOutNote"?: string; "truckId"?: string; "truckNumber"?: string; "tripId"?: string; "grossMinutes"?: number; "breakMinutes"?: number; "netWorkMinutes"?: number; "regularMinutes"?: number; "overtimeMinutes"?: number; "standardShiftMinutes"?: number; "elapsedMinutes"?: number; "isAdjusted"?: boolean; "version"?: number; "breaks"?: Array<AttendanceBreakView>; "adjustments"?: Array<AttendanceAdjustmentView>; };
export type AttendanceSummaryView = { "totalShifts"?: number; "completedShifts"?: number; "activeShifts"?: number; "totalGrossMinutes"?: number; "totalBreakMinutes"?: number; "totalNetWorkMinutes"?: number; "totalRegularMinutes"?: number; "totalOvertimeMinutes"?: number; "pendingAdjustments"?: number; };
export type Attribute = { "policyId"?: string; "truckId": string; "tripId": string; "completedAt": string; "loadedMiles"?: number; "emptyMiles"?: number; "actualMiles": number; "source": Source; "sourceEventId"?: string; "supersedesId"?: string; "reasonCode"?: string; "reason"?: string; };
export type Availability = { "available"?: boolean; "coversFrom"?: string; "coversUntil"?: string; };
export type Backfill = { "entityId"?: string; "recordId"?: string; "dryRun"?: boolean; "eligible"?: boolean; "reason"?: string; };
export type BackfillRequest = { "entityId": string; "recordId": string; "dryRun"?: boolean; };
export type BillingInvoice = { "invoiceId"?: string; "loadId"?: string; "customerId"?: string; "currency"?: string; "purpose"?: string; "economicSign"?: number; "status"?: string; "snapshotId"?: string; "parentInvoiceId"?: string; "billingChainId"?: string; "subtotal"?: number; "tax"?: number; "total"?: number; "lines"?: Array<Line>; "commandId"?: string; "actor"?: string; "capturedAt"?: string; };
export type Bundle = { "location"?: InputLocation; "driverAvailability"?: InputAvailability; "truckAvailability"?: InputAvailability; "capacity"?: InputCapacity; "qualification"?: InputQualification; "route"?: InputRoute; };
export type CalculatePayrollRequest = { "idempotencyKey": string; "payPeriodId": string; "currency": string; "effectiveDate": string; "settlementIds": Array<string>; "jurisdictionOverrides"?: { [key: string]: PayrollJurisdiction; }; "taxInputs"?: { [key: string]: { [key: string]: string; }; }; "supplements"?: Array<Supplement>; };
export type CalculateSettlementRequest = { "driverId": string; "payPeriodId": string; };
export type Candidate = { "id"?: string; "runId"?: string; "loadId"?: string; "tripId"?: string; "driverId"?: string; "truckId"?: string; "ratingSnapshotId"?: string; "feasible"?: boolean; "rejectionCodes"?: Array<string>; "finalScore"?: number; "rank"?: number; "inputFingerprint"?: string; "explanation"?: Explanation; };
export type CandidateContext = { "loadId"?: string; "tripId"?: string; "driverId"?: string; "truckId"?: string; "planningStart"?: string; "planningEnd"?: string; };
export type Capacity = { "cargo"?: Weight; "truck"?: Weight; };
export type CapacityRequest = { "cargo": WeightRequest; "truck": WeightRequest; };
export type Capture = { "policyId"?: string; "truckId": string; "kind": "MEMBERSHIP" | "CAPACITY" | "ACTIVITY"; "status": string; "occurredAt": string; "validUntil": string; "source": Source; "sourceEventId"?: string; "tripId"?: string; "loadId"?: string; "executionReference"?: string; "supersedesEventId"?: string; "reasonCode"?: string; "reason"?: string; };
export type CaptureRequest = { "id": string; "policyId": string; "kind": "VEHICLE_LOCATION" | "DRIVER_AVAILABILITY" | "TRUCK_AVAILABILITY" | "ROUTE" | "CAPACITY" | "QUALIFICATION" | "HOS" | "FORECAST_COST"; "scope": Scope; "source": Source; "unit": string; "observedAt": string; "expiresAt"?: string; "maxAgeSeconds"?: number; "supersedesInputId"?: string; "capacity"?: CapacityRequest; "qualification"?: QualificationRequest; "forecast"?: ForecastRequest; "approvalReference": string; "reasonCode": string; "reason": string; };
export type Captured = { "id"?: string; "policyId"?: string; "kind"?: "VEHICLE_LOCATION" | "DRIVER_AVAILABILITY" | "TRUCK_AVAILABILITY" | "ROUTE" | "CAPACITY" | "QUALIFICATION" | "HOS" | "FORECAST_COST"; "scope"?: Scope; "source"?: Source; "unit"?: string; "observedAt"?: string; "expiresAt"?: string; "maxAgeSeconds"?: number; "evidenceVersion"?: number; "supersedesInputId"?: string; "payload"?: Payload; "approvalReference"?: string; "reasonCode"?: string; "reason"?: string; "capturedBy"?: string; "capturedAt"?: string; "normalizedInputHash"?: string; };
export type CheckInRequest = { "latitude"?: number; "longitude"?: number; "location"?: string; "truckId"?: string; "tripId"?: string; "note"?: string; "timezone"?: string; };
export type CheckOutRequest = { "latitude"?: number; "longitude"?: number; "location"?: string; "note"?: string; };
export type CheckRequest = { "loadIds"?: Array<string>; };
export type CheckResult = { "analyzedLoadCount"?: number; "totalGapsFound"?: number; "newGapsCount"?: number; "autoResolvedCount"?: number; };
export type ClaimRequest = { "claimType": string; "claimValue": string; };
export type ClaimView = { "id"?: string; "claimType"?: string; "claimValue"?: string; };
export type ComponentResult = { "rawValue"?: number; "rawUnit"?: string; "normalizedUtility"?: number; "weight"?: number; "contribution"?: number; };
export type ConfigView = { "gapEnabled"?: boolean; "dispatchEnabled"?: boolean; "dryRun"?: boolean; "defaultProvider"?: string; "activeModel"?: string; "maxTokens"?: number; "cooldownMinutes"?: number; "maxAsks"?: number; };
export type ContainerView = { "id"?: string; "number"?: string; "isoType"?: string; "sealNumber"?: string; "bookingReference"?: string; "billOfLadingNumber"?: string; "isLaden"?: boolean; "grossWeight"?: number; "status"?: string; "currentTerminalId"?: string; "notes"?: string; "loadedAt"?: string; "deliveredAt"?: string; "returnedAt"?: string; "createdAt"?: string; "createdBy"?: string; "lastModifiedAt"?: string; "lastModifiedBy"?: string; };
export type ContractMileageEvidence = { "id"?: string; "loadId"?: string; "componentType"?: "LINEHAUL" | "FSC" | "RATE_TIER" | "MINIMUM_CHARGE"; "contractId"?: string; "contractVersion"?: number; "currency"?: string; "originalValue"?: number; "originalUnit"?: string; "normalizedMiles"?: number; "provenance"?: string; "capturedBy"?: string; "capturedAt"?: string; };
export type ContractMileageRequest = { "componentType": "LINEHAUL" | "FSC" | "RATE_TIER" | "MINIMUM_CHARGE"; "contractId"?: string; "contractVersion"?: number; "originalValue": number; "originalUnit": string; "provenance": string; };
export type Cost = { "costId"?: string; "ledgerVersion"?: number; "category"?: "FUEL" | "DRIVER" | "TOLL" | "ACCESSORIAL" | "PERMIT"; "costBasis"?: string; "status"?: string; "currency"?: string; "amount"?: number; "approvedBy"?: string; "approvedAt"?: string; "forecastPolicyCode"?: string; "forecastPolicyVersion"?: number; "zeroEvidence"?: ZeroCostEvidence; };
export type CostBreakdownReport = { "currency"?: string; "period"?: ReportPeriodDto; "previousPeriod"?: ReportPeriodDto; "totalCost"?: MetricDto; "maintenanceCost"?: MetricDto; "maintenanceRecordCount"?: number; "ambiguousTruckLinkCount"?: number; "categories"?: Array<CostCategoryItem>; "completeness"?: ReportCompleteness; };
export type CostCategoryItem = { "category"?: string; "currentTotal"?: MetricDto; "previousTotal"?: MetricDto; "shareOfTotal"?: MetricDto; "currentRowCount"?: number; "previousRowCount"?: number; };
export type CostClassificationSummary = { "policyName"?: string; "policyVersion"?: string; "currency"?: string; "revenue"?: number; "variableCost"?: number; "allocatedFixedCost"?: number; "excludedCost"?: number; "unclassifiedCost"?: number; "contributionMargin"?: MetricDto; "contributionMarginPercent"?: MetricDto; "allocatedProfit"?: MetricDto; "allocatedMarginPercent"?: MetricDto; "costs"?: Array<CostDetail>; "unallocatedTripCosts"?: Array<CostDetail>; };
export type CostDetail = { "costId"?: string; "tripId"?: string; "category"?: string; "sourceType"?: string; "sourceId"?: string; "costBasis"?: string; "allocationMethod"?: string; "amount"?: number; "currency"?: string; "behavior"?: "VARIABLE" | "FIXED_ALLOCATABLE" | "EXCLUDED" | "UNCLASSIFIED"; "reason"?: string; };
export type CostRequest = { "costId": string; "forecastPolicyCode": string; "forecastPolicyVersion"?: number; "zeroCostReason"?: string; };
export type CreateAccessorialChargeRequest = { "tripId"?: string; "tripStopId"?: string; "type": string; "quantity"?: number; "unit"?: string; "rate"?: number; "freeQuantity"?: number; "customerAmount": number; "companyCostAmount"?: number; "driverPayAmount"?: number; "currency": string; "occurredAt"?: string; "documentId"?: string; "note"?: string; };
export type CreateAttendanceAdjustmentRequest = { "shiftId"?: string; "requestType": string; "requestedCheckInAt"?: string; "requestedCheckOutAt"?: string; "requestedBreakMinutes"?: number; "reason": string; };
export type CreateCustomerRequest = { "name": string; "email"?: string; "phone"?: string; "status": string; "notes"?: string; "taxId"?: string; "isVatExempt": boolean; "addressLine1"?: string; "addressLine2"?: string; "addressCity"?: string; "addressState"?: string; "addressZipCode"?: string; "addressCountry"?: string; "paymentTermsDays"?: number; "defaultCurrency"?: string; "code"?: string; "contactName"?: string; "contactPhone"?: string; };
export type CreateDriverAccidentRequest = { "truckId": string; "tripId"?: string; "accidentType": string; "severity": string; "accidentDateTime": string; "latitude": number; "longitude": number; "address"?: string; "description"?: string; "weatherConditions"?: string; "roadConditions"?: string; "anyInjuries": boolean; "numberOfInjuries"?: number; "injuryDescription"?: string; "vehicleDamaged": boolean; "vehicleDamageDescription"?: string; "estimatedDamageCost"?: number; "vehicleDrivable": boolean; "policeReportFiled": boolean; "policeReportNumber"?: string; "insuranceNotified": boolean; "insuranceNotifiedAt"?: string; "insuranceClaimNumber"?: string; "status"?: string; "documentId"?: string; };
export type CreateDriverBankAccountRequest = { "bankName": string; "accountNumber": string; "accountHolderName": string; "primary": boolean; };
export type CreateDriverCertificationRequest = { "type": string; "name": string; "issuedDate": string; "expiryDate"?: string; "issuer"?: string; "documentId"?: string; };
export type CreateDriverDependentRequest = { "fullName": string; "relationship": string; "dateOfBirth"?: string; "nationalIdNumber"?: string; "taxCode"?: string; "deductionStartDate"?: string; "deductionEndDate"?: string; };
export type CreateDriverEmergencyContactRequest = { "fullName": string; "relationship": string; "phoneNumber": string; "address"?: string; "primary": boolean; };
export type CreateDriverHealthCheckRequest = { "checkedDate": string; "expiryDate": string; "facility": string; "conclusion": string; "documentId"?: string; };
export type CreateDriverInsuranceRequest = { "socialInsuranceNumber"?: string; "healthInsuranceCardNumber"?: string; "registeredClinic"?: string; "participationStartDate": string; "participationEndDate"?: string; "socialInsuranceStatus"?: string; "healthInsuranceStatus"?: string; "unemploymentInsuranceStatus"?: string; "insuredSalary"?: number; "healthInsuranceExpiryDate"?: string; "note"?: string; };
export type CreateDriverLicenseRequest = { "licenseNumber": string; "licenseClass": string; "endorsements"?: string; "issuingCountry": string; "issuingRegion"?: string; "issuedDate": string; "expiryDate": string; "issuedPlace"?: string; "remainingPoints"?: number; "medicalCertificateExpiryDate"?: string; "documentId"?: string; "frontImageDocumentId"?: string; "backImageDocumentId"?: string; };
export type CreateDriverViolationRequest = { "violationDate": string; "violationType": string; "description": string; "fineAmount"?: number; "fineCurrency"?: string; "tripId"?: string; "documentId"?: string; "resolutionStatus"?: string; };
export type CreateEmployeeRequest = { "email": string; "firstName": string; "lastName": string; "phoneNumber"?: string; "salaryType": string; "status": string; "joinedDate": string; "roleId"?: string; "salaryAmount": number; "salaryCurrency": string; "addressLine1"?: string; "addressLine2"?: string; "addressCity"?: string; "addressState"?: string; "addressZipCode"?: string; "addressCountry"?: string; };
export type CreateEmploymentContractRequest = { "contractNumber": string; "contractType": string; "signedDate": string; "effectiveDate": string; "expiryDate"?: string; "documentId"?: string; "terminationDate"?: string; "terminationReason"?: string; };
export type CreateInspectionRequest = { "loadId": string; "type": string; "vin"?: string; "vehicleYear"?: number; "vehicleMake"?: string; "vehicleModel"?: string; "vehicleBodyClass"?: string; "containerNumber"?: string; "sealNumber"?: string; "notes"?: string; "inspectorSignature"?: string; "latitude"?: number; "longitude"?: number; "inspectedAt": string; "inspectedById": string; };
export type CreateInvoiceRequest = { "type": string; "status": string; "taxBehavior"?: string; "notes"?: string; "dueDate"?: string; "loadId"?: string; "customerId"?: string; "employeeId"?: string; "subtotalAmount": number; "subtotalCurrency": string; "taxTotalAmount": number; "taxTotalCurrency": string; "totalAmount"?: number; "totalCurrency"?: string; "periodStart"?: string; "periodEnd"?: string; "totalDistanceDriven"?: number; };
export type CreateLoadExceptionRequest = { "type": string; "reason": string; "occurredAt"?: string; };
export type CreateLoadRequest = { "name": string; "type": string; "status": string; "distance": number; "isInProximity": boolean; "customerId": string; "assignedTruckId"?: string; "assignedDispatcherId"?: string; "source": string; "requestedPickupDate"?: string; "requestedDeliveryDate"?: string; "notes"?: string; "isHazmat": boolean; "hazmatClass"?: string; "unNumber"?: string; "containerId"?: string; "originTerminalId"?: string; "destinationTerminalId"?: string; "externalSourceProvider"?: string; "externalSourceId"?: string; "externalBrokerReference"?: string; "deliveryCostAmount": number; "deliveryCostCurrency": string; "originAddressLine1": string; "originAddressLine2"?: string; "originAddressCity": string; "originAddressState": string; "originAddressZipCode": string; "originAddressCountry": string; "originLocationLatitude": number; "originLocationLongitude": number; "destinationAddressLine1": string; "destinationAddressLine2"?: string; "destinationAddressCity": string; "destinationAddressState": string; "destinationAddressZipCode": string; "destinationAddressCountry": string; "destinationLocationLatitude": number; "destinationLocationLongitude": number; "requestedPickupBusinessDate"?: string; "requestedPickupDateProvenance"?: PickupBusinessDateProvenance; "weightLbs"?: number; "volumeCuft"?: number; "pricing"?: LoadPricingProvenance; };
export type CreatePaymentRequest = { "status": string; "invoiceId": string; "amountAmount": number; "amountCurrency": string; "description"?: string; "referenceNumber"?: string; "idempotencyKey": string; "stripePaymentMethodId"?: string; "stripePaymentIntentId"?: string; "recordedAt"?: string; "billingAddressLine1": string; "billingAddressLine2"?: string; "billingAddressCity": string; "billingAddressState": string; "billingAddressZipCode": string; "billingAddressCountry": string; };
export type CreateRequest = { "idempotencyKey": string; "policyId": string; "targets": Array<Target>; "driverIds": Array<string>; "truckIds": Array<string>; "sourceSelections": Array<SourceSelection>; };
export type CreateRoleRequest = { "name": string; "displayName"?: string; "claims": Array<ClaimRequest>; };
export type CreateShipmentCostRequest = { "tripId"?: string; "truckId"?: string; "driverId"?: string; "category": string; "costBasis": string; "status"?: string; "sourceType": string; "sourceId"?: string; "allocationMethod"?: string; "quantity"?: number; "unit"?: string; "unitRate"?: number; "amount": number; "currency": string; "incurredAt"?: string; "note"?: string; };
export type CreateTerminalRequest = { "name": string; "code": string; "countryCode": string; "type": string; "notes"?: string; "addressCity": string; "addressCountry": string; "addressLine1": string; "addressLine2"?: string; "addressState": string; "addressZipCode": string; "latitude"?: number; "longitude"?: number; "workingHoursOpen"?: string; "workingHoursClose"?: string; };
export type CreateTripRequest = { "name": string; "totalDistance": number; "status": string; "truckId"?: string; };
export type CreateTruckRequest = { "number": string; "type": string; "vehicleCapacity": number; "status": string; "make"?: string; "model"?: string; "year"?: number; "vin"?: string; "licensePlate"?: string; "licensePlateState"?: string; "isHazmatPlacarded": boolean; "mainDriverId"?: string; "secondaryDriverId"?: string; "adrEquipmentIsAdrCertified"?: boolean; "adrEquipmentAllowedClasses"?: string; "adrEquipmentOrangePlateNumber"?: string; };
export type Credit = { "idempotencyKey": string; "lines": Array<CreditLine>; "taxDecision": TaxDecision; "reasonCode": string; "reason": string; };
export type CreditLine = { "originalLineId": string; "amount": number; "taxAmount": number; "quantity"?: number; };
export type CurrentUserResponse = { "subject": string; "email": string | null; "tenantId": string; "roles": Array<string>; "employeeId": string | null; };
export type CustomerBalanceReport = { "customerId"?: string; "totalInvoiced"?: number; "totalPaid"?: number; "openBalance"?: number; "currency"?: string; "invoiceCount"?: number; };
export type CustomerConcentrationReport = { "currency"?: string; "period"?: ReportPeriodDto; "totalRevenue"?: MetricDto; "attributedRevenue"?: MetricDto; "unlinkedRevenue"?: MetricDto; "top1Share"?: MetricDto; "top3Share"?: MetricDto; "top5Share"?: MetricDto; "hhi"?: MetricDto; "customersConsidered"?: number; "customersReturned"?: number; "customersWithoutRevenue"?: number; "invoicesWithoutCustomer"?: number; "limit"?: number; "rows"?: Array<CustomerConcentrationRow>; "completeness"?: ReportCompleteness; };
export type CustomerConcentrationRow = { "customerId"?: string; "customerName"?: string; "revenue"?: MetricDto; "shareOfRevenue"?: MetricDto; "invoiceCount"?: number; };
export type CustomerView = { "id"?: string; "name"?: string; "email"?: string; "phone"?: string; "status"?: string; "notes"?: string; "taxId"?: string; "isVatExempt"?: boolean; "addressLine1"?: string; "addressLine2"?: string; "addressCity"?: string; "addressState"?: string; "addressZipCode"?: string; "addressCountry"?: string; "paymentTermsDays"?: number; "defaultCurrency"?: string; "createdAt"?: string; "code"?: string; "contactName"?: string; "contactPhone"?: string; };
export type DeliveryDelayReport = { "eligibleLoads"?: number; "totalLateLoads"?: number; "lateDeliveryPercentage"?: number; "averageDelayMinutes"?: number; "maxDelayMinutes"?: number; };
export type DetentionCalculationRequest = { "freeMinutes"?: number; "blockMinutes"?: number; "hourlyRate": number; "driverHourlyRate"?: number; "currency": string; };
export type DetentionCalculationResult = { "stopId"?: string; "dwellMinutes"?: number; "excessMinutes"?: number; "billableUnits"?: number; "customerAmount"?: number; "driverPayAmount"?: number; "currency"?: string; "dwellSeconds"?: number; "excessSeconds"?: number; };
export type DismissRequest = { "reason": string; };
export type DocumentView = { "id"?: string; "ownerType"?: string; "fileName"?: string; "originalFileName"?: string; "contentType"?: string; "fileSizeBytes"?: number; "blobPath"?: string; "blobContainer"?: string; "type"?: string; "status"?: string; "description"?: string; "uploadedById"?: string; "uploadedByName"?: string; "loadId"?: string; "truckId"?: string; "employeeId"?: string; "recipientName"?: string; "capturedAt"?: string; "captureLatitude"?: number; "captureLongitude"?: number; "notes"?: string; "expiryDate"?: string; "expiryStatus"?: "VALID" | "EXPIRING_SOON" | "EXPIRED"; };
export type DriverAccidentView = { "id"?: string; "driverId"?: string; "truckId"?: string; "tripId"?: string; "accidentType"?: string; "severity"?: string; "accidentDateTime"?: string; "latitude"?: number; "longitude"?: number; "address"?: string; "description"?: string; "weatherConditions"?: string; "roadConditions"?: string; "anyInjuries"?: boolean; "numberOfInjuries"?: number; "injuryDescription"?: string; "vehicleDamaged"?: boolean; "vehicleDamageDescription"?: string; "estimatedDamageCost"?: number; "vehicleDrivable"?: boolean; "policeReportFiled"?: boolean; "policeReportNumber"?: string; "insuranceNotified"?: boolean; "insuranceNotifiedAt"?: string; "insuranceClaimNumber"?: string; "status"?: string; "documentIds"?: Array<string>; };
export type DriverAttendanceOverviewRowView = { "driverId"?: string; "driverName"?: string; "totalShifts"?: number; "completedShifts"?: number; "activeShifts"?: number; "totalGrossMinutes"?: number; "totalBreakMinutes"?: number; "totalNetWorkMinutes"?: number; "totalRegularMinutes"?: number; "totalOvertimeMinutes"?: number; "activeShiftStatus"?: string; "activeShiftCheckInAt"?: string; "pendingAdjustments"?: number; };
export type DriverAttendanceTimelineView = { "driverId"?: string; "driverName"?: string; "fromDate"?: string; "toDate"?: string; "timezone"?: string; "activeShift"?: AttendanceShiftView; "summary"?: AttendanceSummaryView; "shifts"?: Array<AttendanceShiftView>; };
export type DriverBankAccountSensitiveView = { "id"?: string; "driverId"?: string; "bankName"?: string; "accountNumber"?: string; "accountHolderName"?: string; "primary"?: boolean; "active"?: boolean; "createdAt"?: string; "lastModifiedAt"?: string; };
export type DriverBankAccountView = { "id"?: string; "driverId"?: string; "bankName"?: string; "accountNumber"?: string; "accountHolderName"?: string; "primary"?: boolean; "active"?: boolean; "createdAt"?: string; "lastModifiedAt"?: string; };
export type DriverCertificationView = { "id"?: string; "driverId"?: string; "type"?: string; "name"?: string; "issuedDate"?: string; "expiryDate"?: string; "issuer"?: string; "documentId"?: string; "active"?: boolean; "createdAt"?: string; "lastModifiedAt"?: string; "expiryStatus"?: "VALID" | "EXPIRING_SOON" | "EXPIRED"; };
export type DriverComplianceStatusView = { "hasActiveRecord"?: boolean; "expiryStatus"?: "VALID" | "EXPIRING_SOON" | "EXPIRED"; };
export type DriverDependentSensitiveView = { "id"?: string; "driverId"?: string; "fullName"?: string; "relationship"?: string; "dateOfBirth"?: string; "nationalIdNumber"?: string; "taxCode"?: string; "deductionStartDate"?: string; "deductionEndDate"?: string; "active"?: boolean; "createdAt"?: string; "lastModifiedAt"?: string; };
export type DriverDependentView = { "id"?: string; "driverId"?: string; "fullName"?: string; "relationship"?: string; "dateOfBirth"?: string; "nationalIdNumber"?: string; "taxCode"?: string; "deductionStartDate"?: string; "deductionEndDate"?: string; "active"?: boolean; "createdAt"?: string; "lastModifiedAt"?: string; };
export type DriverEmergencyContactView = { "id"?: string; "driverId"?: string; "fullName"?: string; "relationship"?: string; "phoneNumber"?: string; "address"?: string; "primary"?: boolean; "active"?: boolean; "createdAt"?: string; "lastModifiedAt"?: string; };
export type DriverExpiringItemView = { "itemId"?: string; "driverId"?: string; "driverName"?: string; "type"?: string; "itemName"?: string; "expiryDate"?: string; "daysUntilExpiry"?: number; "expiryStatus"?: "VALID" | "EXPIRING_SOON" | "EXPIRED"; };
export type DriverHealthCheckView = { "id"?: string; "driverId"?: string; "checkedDate"?: string; "expiryDate"?: string; "facility"?: string; "conclusion"?: string; "documentId"?: string; "active"?: boolean; "createdAt"?: string; "lastModifiedAt"?: string; "expiryStatus"?: "VALID" | "EXPIRING_SOON" | "EXPIRED"; };
export type DriverInsuranceSensitiveView = { "id"?: string; "driverId"?: string; "socialInsuranceNumber"?: string; "healthInsuranceCardNumber"?: string; "registeredClinic"?: string; "participationStartDate"?: string; "participationEndDate"?: string; "socialInsuranceStatus"?: string; "healthInsuranceStatus"?: string; "unemploymentInsuranceStatus"?: string; "insuredSalary"?: number; "healthInsuranceExpiryDate"?: string; "note"?: string; "active"?: boolean; "createdAt"?: string; "lastModifiedAt"?: string; "expiryStatus"?: "VALID" | "EXPIRING_SOON" | "EXPIRED"; };
export type DriverInsuranceView = { "id"?: string; "driverId"?: string; "socialInsuranceNumber"?: string; "healthInsuranceCardNumber"?: string; "registeredClinic"?: string; "participationStartDate"?: string; "participationEndDate"?: string; "socialInsuranceStatus"?: string; "healthInsuranceStatus"?: string; "unemploymentInsuranceStatus"?: string; "insuredSalary"?: number; "healthInsuranceExpiryDate"?: string; "note"?: string; "active"?: boolean; "createdAt"?: string; "lastModifiedAt"?: string; "expiryStatus"?: "VALID" | "EXPIRING_SOON" | "EXPIRED"; };
export type DriverLicenseSensitiveView = { "id"?: string; "driverId"?: string; "licenseNumber"?: string; };
export type DriverLicenseView = { "id"?: string; "driverId"?: string; "licenseNumber"?: string; "licenseClass"?: string; "endorsements"?: string; "issuingCountry"?: string; "issuingRegion"?: string; "issuedDate"?: string; "expiryDate"?: string; "medicalCertificateExpiryDate"?: string; "issuedPlace"?: string; "remainingPoints"?: number; "documentId"?: string; "frontImageDocumentId"?: string; "backImageDocumentId"?: string; "active"?: boolean; "createdAt"?: string; "lastModifiedAt"?: string; "expiryStatus"?: "VALID" | "EXPIRING_SOON" | "EXPIRED"; "medicalCertificateExpiryStatus"?: "VALID" | "EXPIRING_SOON" | "EXPIRED"; };
export type DriverOperationalStatusView = { "driverId"?: string; "availability"?: string; "defaultVehicleId"?: string; "currentTripId"?: string; "lastKnownLatitude"?: number; "lastKnownLongitude"?: number; "lastKnownAt"?: string; "leaveBalanceDays"?: number; "createdAt"?: string; "lastModifiedAt"?: string; };
export type DriverPayPolicyRequest = { "policyCode": string; "name": string; "driverId"?: string; "payMethod": string; "perMileRate"?: number; "perLoadRate"?: number; "hourlyRate"?: number; "dailyRate"?: number; "flatRate"?: number; "revenuePercentage"?: number; "mileageBasis"?: string; "revenueBasis"?: string; "detentionRate"?: number; "detentionFreeMinutes"?: number; "detentionBlockMinutes"?: number; "layoverRate"?: number; "stopPayRate"?: number; "currency": string; "effectiveFrom": string; "effectiveTo"?: string; };
export type DriverPayPolicyView = { "id"?: string; "policyCode"?: string; "name"?: string; "driverId"?: string; "payMethod"?: string; "perMileRate"?: number; "perLoadRate"?: number; "hourlyRate"?: number; "dailyRate"?: number; "flatRate"?: number; "revenuePercentage"?: number; "mileageBasis"?: string; "revenueBasis"?: string; "detentionRate"?: number; "detentionFreeMinutes"?: number; "detentionBlockMinutes"?: number; "layoverRate"?: number; "stopPayRate"?: number; "currency"?: string; "effectiveFrom"?: string; "effectiveTo"?: string; "policyVersion"?: number; "active"?: boolean; };
export type DriverProfileCounts = { "personalProfiles"?: number; "licenses"?: number; "healthChecks"?: number; "certifications"?: number; "emergencyContacts"?: number; "contracts"?: number; "insurances"?: number; "dependents"?: number; "bankAccounts"?: number; "operationalStatuses"?: number; "violations"?: number; "accidents"?: number; "documents"?: number; };
export type DriverProfileSensitiveView = { "id"?: string; "driverId"?: string; "dateOfBirth"?: string; "gender"?: string; "nationality"?: string; "maritalStatus"?: string; "educationLevel"?: string; "nationalIdNumber"?: string; "nationalIdIssuedDate"?: string; "nationalIdIssuedPlace"?: string; "personalTaxCode"?: string; "avatarUrl"?: string; "permanentAddress"?: string; "temporaryAddress"?: string; "hometown"?: string; "createdAt"?: string; "lastModifiedAt"?: string; };
export type DriverProfileSummaryView = { "driverId"?: string; "counts"?: DriverProfileCounts; "license"?: DriverComplianceStatusView; "healthCheck"?: DriverComplianceStatusView; "contract"?: DriverComplianceStatusView; "healthInsurance"?: DriverComplianceStatusView; "upcomingExpirations"?: Array<DriverExpiringItemView>; "upcomingExpirationsTruncated"?: boolean; };
export type DriverProfileView = { "id"?: string; "driverId"?: string; "dateOfBirth"?: string; "gender"?: string; "nationality"?: string; "maritalStatus"?: string; "educationLevel"?: string; "nationalIdNumber"?: string; "nationalIdIssuedDate"?: string; "nationalIdIssuedPlace"?: string; "personalTaxCode"?: string; "avatarUrl"?: string; "permanentAddress"?: string; "temporaryAddress"?: string; "hometown"?: string; "createdAt"?: string; "lastModifiedAt"?: string; };
export type DriverRankingItem = { "driverId"?: string; "driverName"?: string; "avatarUrl"?: string; "rank"?: number; "score"?: number; "completedLoads"?: number; "totalMiles"?: number; "onTimePercent"?: number; "revenue"?: number; "driverPay"?: number; "revenuePerMile"?: number; "exceptionsCount"?: number; "isMock"?: boolean; };
export type DriverRankingReport = { "period"?: ReportPeriodDto; "currency"?: string; "sortBy"?: string; "drivers"?: Array<DriverRankingItem>; "weights"?: DriverRankingWeights; "isMock"?: boolean; };
export type DriverRankingWeights = { "onTimeWeight"?: number; "productivityWeight"?: number; "revenueWeight"?: number; };
export type DriverSettlementView = { "id"?: string; "settlementNumber"?: string; "driverId"?: string; "payPeriodId"?: string; "settlementType"?: string; "status"?: string; "currency"?: string; "grossEarnings"?: number; "reimbursementAmount"?: number; "deductionAmount"?: number; "settlementNet"?: number; "calculatedAt"?: string; "approvedAt"?: string; "lockedAt"?: string; "lines"?: Array<SettlementLineView>; "parentSettlementId"?: string; "sequenceNumber"?: number; "policyId"?: string; "policyVersion"?: number; "validationReason"?: string; "driverName"?: string; "payPeriodCode"?: string; "allowedActions"?: Array<string>; };
export type DriverViolationView = { "id"?: string; "driverId"?: string; "violationDate"?: string; "violationType"?: string; "description"?: string; "fineAmount"?: number; "fineCurrency"?: string; "tripId"?: string; "documentId"?: string; "resolutionStatus"?: string; "active"?: boolean; };
export type Durations = { "truckId"?: string; "scopeSeconds"?: number; "membershipSeconds"?: number; "capacitySeconds"?: number; "productiveSeconds"?: number; "gapSeconds"?: number; "conflictSeconds"?: number; "eventCount"?: number; };
export type EmployeeView = { "id"?: string; "email"?: string; "firstName"?: string; "lastName"?: string; "phoneNumber"?: string; "salaryType"?: string; "status"?: string; "joinedDate"?: string; "roleId"?: string; "roleName"?: string; "salaryAmount"?: number; "salaryCurrency"?: string; "addressLine1"?: string; "addressLine2"?: string; "addressCity"?: string; "addressState"?: string; "addressZipCode"?: string; "addressCountry"?: string; };
export type EmploymentContractView = { "id"?: string; "driverId"?: string; "contractNumber"?: string; "contractType"?: string; "signedDate"?: string; "effectiveDate"?: string; "expiryDate"?: string; "documentId"?: string; "terminationDate"?: string; "terminationReason"?: string; "active"?: boolean; "createdAt"?: string; "lastModifiedAt"?: string; "expiryStatus"?: "VALID" | "EXPIRING_SOON" | "EXPIRED"; };
export type Event = { "id"?: string; "policyId"?: string; "truckId"?: string; "kind"?: "MEMBERSHIP" | "CAPACITY" | "ACTIVITY"; "status"?: string; "classification"?: string; "occurredAt"?: string; "validUntil"?: string; "source"?: Source; "sourceEventId"?: string; "tripId"?: string; "loadId"?: string; "executionReference"?: string; "supersedesEventId"?: string; "reasonCode"?: string; "reason"?: string; "capturedBy"?: string; "capturedAt"?: string; "normalizedInputHash"?: string; };
export type ExceptionSummaryReport = { "totalExceptions"?: number; "resolvedExceptions"?: number; "unresolvedExceptions"?: number; "averageResolutionMinutes"?: number; "countByType"?: { [key: string]: number; }; };
export type ExecutiveSummaryReport = { "period"?: ReportPeriodDto; "generatedAt"?: string; "fleetSize"?: MetricDto; "activeCustomers"?: MetricDto; "onTimeDeliveryPct"?: MetricDto; "trucksWithLoadsPct"?: MetricDto; "loadedMilesPct"?: MetricDto; "fleetUtilizationPct"?: MetricDto; "difotPct"?: MetricDto; "completeness"?: ReportCompleteness; };
export type ExpenseSummaryReport = { "totalApprovedAmount"?: number; "currency"?: string; "byCategory"?: { [key: string]: number; }; "count"?: number; };
export type Explanation = { "context"?: CandidateContext; "facts"?: Facts; "evidence"?: Bundle; "hos"?: InputAssessment; "forecast"?: Result; "feasible"?: boolean; "rejectionCodes"?: Array<string>; "score"?: Score; "databaseStateFingerprint"?: string; };
export type Facts = { "statuses"?: { [key: string]: string; }; "requestedPickupBusinessDate"?: string; "acceptedRatingSnapshotId"?: string; "sameTenantAndTripLoadContext"?: boolean; "loadPreDispatch"?: boolean; "tripPreDispatch"?: boolean; "routingLocationsAvailable"?: boolean; "conflictingActiveAssignment"?: boolean; };
export type FeaturesView = { "gapDetection"?: boolean; "dispatchOptimization"?: boolean; "dryRun"?: boolean; "autonomousModeLocked"?: boolean; "llmProvider"?: string; "activeModel"?: string; "maxTokens"?: number; "cooldownMinutes"?: number; "maxAsks"?: number; };
export type Forecast = { "accessorialApplicable"?: boolean; "permitApplicable"?: boolean; "costs"?: Array<Cost>; };
export type ForecastRequest = { "accessorialApplicable": boolean; "permitApplicable": boolean; "costs": Array<CostRequest>; };
export type FuelIndexObservation = { "provider"?: string; "region"?: string; "seriesIdentifier"?: string; "observationDate"?: string; "value"?: number; "currency"?: string; "unit"?: string; "frequency"?: string; "fuelType"?: string; "includingTaxes"?: boolean; "retrievedAt"?: string; "providerVersion"?: string; "contentHash"?: string; };
export type FuelReport = { "totalFuelCost"?: number; "totalGallons"?: number; "averageCostPerGallon"?: number; "currency"?: string; "mpg"?: MetricDto; };
export type FuelSurchargeResult = { "policy"?: IndexBasedFscPolicy; "index"?: FuelIndexObservation; "mileage"?: ResolvedRatingMileage; "rawPerMile"?: number; "perMile"?: number; "unroundedTotal"?: number; "total"?: number; "currency"?: string; "roundingPolicyCode"?: string; "roundingPolicyVersion"?: number; };
export type GenerateInvoiceRequest = { "idempotencyKey": string; "snapshotId": string; "taxDecision": TaxDecision; "lineTaxes": Array<LineTax>; };
export type Identity = { "version"?: string; "sourceCommit"?: string; "sourceHash"?: string; "buildId"?: string; "dirty"?: boolean; "builtAt"?: string; };
export type Impact = { "originalSettlementId"?: string; "affectedDocumentId"?: string; "adjustmentSettlementId"?: string; "economicDelta"?: number; "payDelta"?: number; "outcome"?: string; "commandId"?: string; };
export type IndexBasedFscPolicy = { "mileageBasis"?: "CONTRACT_MILES" | "PLANNED_LOAD_MILES" | "ACTUAL_LOADED_MILES" | "ACTUAL_ALL_MILES"; "indexProvider"?: string; "indexRegion"?: string; "maxIndexAgeDays"?: number; "contractMpg"?: number; "baseFuelPrice"?: number; "priceCurrency"?: string; "priceUnit"?: string; };
export type InputAssessment = { "value"?: Assessment; "provenance"?: Provenance; };
export type InputAvailability = { "value"?: Availability; "provenance"?: Provenance; };
export type InputCapacity = { "value"?: Capacity; "provenance"?: Provenance; };
export type InputCost = { "value"?: Cost; "provenance"?: Provenance; };
export type InputLocation = { "value"?: Location; "provenance"?: Provenance; };
export type InputQualification = { "value"?: Qualification; "provenance"?: Provenance; };
export type InputRoute = { "value"?: Route; "provenance"?: Provenance; };
export type InspectionView = { "id"?: string; "loadId"?: string; "type"?: string; "vin"?: string; "vehicleYear"?: number; "vehicleMake"?: string; "vehicleModel"?: string; "vehicleBodyClass"?: string; "containerNumber"?: string; "sealNumber"?: string; "notes"?: string; "latitude"?: number; "longitude"?: number; "inspectedAt"?: string; "inspectedById"?: string; "inspectedByName"?: string; };
export type InvoiceLineView = { "id"?: string; "invoiceId"?: string; "description"?: string; "type"?: string; "quantity"?: number; "order"?: number; "notes"?: string; "taxRatePercent"?: number; "taxAmount"?: number; "taxCode"?: string; "amountAmount"?: number; "amountCurrency"?: string; "ratingSourceId"?: string; "creditedLineId"?: string; "creditedQuantity"?: number; };
export type InvoiceView = { "id"?: string; "number"?: number; "type"?: string; "status"?: string; "taxBehavior"?: string; "notes"?: string; "dueDate"?: string; "loadId"?: string; "customerId"?: string; "customerName"?: string; "employeeId"?: string; "employeeName"?: string; "subtotalAmount"?: number; "subtotalCurrency"?: string; "taxTotalAmount"?: number; "taxTotalCurrency"?: string; "totalAmount"?: number; "totalCurrency"?: string; "sentAt"?: string; "sentToEmail"?: string; "periodStart"?: string; "periodEnd"?: string; "totalDistanceDriven"?: number; "invoicePurpose"?: string; "economicSign"?: number; "ratingSnapshotId"?: string; "parentInvoiceId"?: string; "billingChainId"?: string; };
export type Issue = { "idempotencyKey": string; };
export type Item = { "id"?: string; "driverId"?: string; "status"?: string; "currency"?: string; "grossAmount"?: number; "incomeTaxAmount"?: number; "insuranceAmount"?: number; "otherDeductionAmount"?: number; "reimbursementAmount"?: number; "netAmount"?: number; "taxAvailability"?: string; "validationReason"?: string; "jurisdiction"?: PayrollJurisdiction; "workerClassification"?: "EMPLOYEE" | "CONTRACTOR"; "policyId"?: string; "policyVersion"?: number; "effectiveDate"?: string; "settlementIds"?: Array<string>; "calculationSnapshotJson"?: string; "noPaymentRequiredAt"?: string; "noPaymentRequiredBy"?: string; "noPaymentReasonCode"?: string; "noPaymentReason"?: string; };
export type Knot = { "raw"?: number; "utility"?: number; };
export type KnownOperatingCpmReport = { "knownOperatingCost"?: number; "eligibleRecordedMiles"?: number; "knownOperatingCostPerMile"?: MetricDto; "currency"?: string; "driverCostIncluded"?: boolean; "fixedCostIncluded"?: boolean; "allocationComplete"?: boolean; "expenseOperatingCost"?: number; "maintenanceCost"?: number; "knownOperatingCostMetric"?: MetricDto; "maintenanceCurrencyReason"?: string; };
export type LaneProfitabilityReport = { "originState"?: string; "destinationState"?: string; "currency"?: string; "loadCount"?: number; "totalRevenue"?: number; "totalCost"?: number; "totalProfit"?: number; "averageMarginPercent"?: number; "totalMiles"?: number; "averageRpm"?: number; "totalMilesMetric"?: MetricDto; "averageRpmMetric"?: MetricDto; "totalProfitMetric"?: MetricDto; "averageMarginMetric"?: MetricDto; "costClassification"?: CostClassificationSummary; };
export type LarkBaseRecord = { "record_id"?: string; "fields"?: Record<string, unknown>; };
export type LarkCallbackRequest = { "code"?: string; "state"?: string; "error"?: string; "errorDescription"?: string; "returnTo"?: string; };
export type LarkLoginResult = { "accessToken"?: string; "tokenType"?: string; "expiresIn"?: number; "subject"?: string; "email"?: string; "tenantId"?: string; "roles"?: Array<string>; "returnTo"?: string; "name"?: string; "employeeId"?: string; };
export type LarkSyncView = { "entityId": string; "domain": string; "state": string; "recordId"?: string; "lastSyncedAt"?: string; "lastError"?: string; "unchanged"?: boolean; };
export type Line = { "lineId"?: string; "componentType"?: string; "sourceId"?: string; "description"?: string; "amount"?: number; "taxAmount"?: number; "creditedLineId"?: string; "creditedQuantity"?: number; };
export type LineTax = { "componentType": string; "sourceId": string; "taxAmount": number; };
export type LoadCapabilities = { "canApprove"?: boolean; "canReject"?: boolean; "canRerun"?: boolean; "canViewRuns"?: boolean; };
export type LoadEtaView = { "loadId"?: string; "tripId"?: string; "available"?: boolean; "unavailableReason"?: string; "computedAt"?: string; "pickupEta"?: string; "pickupEtaSource"?: string; "deliveryEta"?: string; "deliveryEtaSource"?: string; "deliveryLateMinutes"?: number; "limitations"?: Array<string>; };
export type LoadEventView = { "id"?: string; "loadId"?: string; "tripId"?: string; "tripStopId"?: string; "eventType"?: string; "previousStatus"?: string; "newStatus"?: string; "occurredAt"?: string; "latitude"?: number; "longitude"?: number; "source"?: string; "actorId"?: string; "documentId"?: string; "note"?: string; };
export type LoadExceptionView = { "id"?: string; "loadId"?: string; "type"?: string; "reason"?: string; "occurredAt"?: string; "resolved"?: boolean; "resolvedAt"?: string; "resolution"?: string; "reportedById"?: string; "reportedByName"?: string; "createdAt"?: string; };
export type LoadFinancialSummary = { "loadId"?: string; "loadNumber"?: string; "currency"?: string; "quotedRevenue"?: number; "actualInvoicedRevenue"?: number; "actualCost"?: number; "estimatedCost"?: number; "costVariance"?: number; "contributionMargin"?: number; "allocatedProfit"?: number; "marginPercent"?: number; "totalMiles"?: number; "loadedMiles"?: number; "emptyMiles"?: number; "revenuePerTotalMile"?: number; "costPerTotalMile"?: number; "breakEvenLoadedRate"?: number; "costs"?: Array<ShipmentCostView>; "accessorials"?: Array<AccessorialChargeView>; "mileageMetrics"?: ProfitabilityMileageMetrics; "contributionMarginMetric"?: MetricDto; "allocatedProfitMetric"?: MetricDto; "marginPercentMetric"?: MetricDto; "costVarianceMetric"?: MetricDto; "costClassification"?: CostClassificationSummary; };
export type LoadItemRequest = { "description": string; "sku"?: string; "quantity": number; "unit": string; "weightLbs"?: number; "volumeCuft"?: number; };
export type LoadItemView = { "id"?: string; "lineNo"?: number; "description"?: string; "sku"?: string; "quantity"?: number; "unit"?: string; "weightLbs"?: number; "volumeCuft"?: number; };
export type LoadItemsView = { "loadId"?: string; "items"?: Array<LoadItemView>; "totalWeightLbs"?: number; "totalVolumeCuft"?: number; "loadWeightLbs"?: number; "loadVolumeCuft"?: number; };
export type LoadOperationalRiskView = { "load"?: LoadView; "unassignedTruck"?: boolean; "riskReasons"?: Array<RiskReason>; };
export type LoadPricingProvenance = { "source": string; "quoteInputHash"?: string; "quoteResultHash"?: string; "reason"?: string; "pricingDate"?: string; };
export type LoadProfitabilityReport = { "loadId"?: string; "currency"?: string; "actualRevenue"?: number; "actualCost"?: number; "contributionMargin"?: number; "allocatedProfit"?: number; "marginPercent"?: MetricDto; "revenuePerTotalMile"?: MetricDto; "costPerTotalMile"?: MetricDto; "breakEvenLoadedRate"?: MetricDto; "estimatedCost"?: number; "costVariance"?: MetricDto; "contributionMarginMetric"?: MetricDto; "allocatedProfitMetric"?: MetricDto; "costClassification"?: CostClassificationSummary; };
export type LoadRevenueSummary = { "loadId"?: string; "subtotalRevenue"?: number; "taxAmount"?: number; "totalInvoiceAmount"?: number; "paidAmount"?: number; "openBalance"?: number; "currency"?: string; "distanceBasis"?: string; "revenuePerMile"?: number; };
export type LoadStatusView = { "loadId"?: string; "gapStatus"?: string; "blockingGapsCount"?: number; "warningGapsCount"?: number; "dispatchStatus"?: string; "latestSessionId"?: string; "latestDecisionId"?: string; "suggestedTruckId"?: string; "suggestedTruckNumber"?: string; "capabilities"?: LoadCapabilities; "latestRunId"?: string; "latestRunStatus"?: string; "latestRunResultCode"?: string; "latestRunSummary"?: string; "latestRunAt"?: string; };
export type LoadTimelineResponse = { "loadId"?: string; "loadNumber"?: string; "currentStatus"?: string; "events"?: Array<LoadEventView>; "pagination"?: PageInfo; };
export type LoadView = { "id"?: string; "version"?: number; "number"?: number; "name"?: string; "type"?: string; "status"?: string; "distance"?: number; "weightLbs"?: number; "volumeCuft"?: number; "isInProximity"?: boolean; "dispatchedAt"?: string; "pickedUpAt"?: string; "deliveredAt"?: string; "cancelledAt"?: string; "customerId"?: string; "customerName"?: string; "assignedTruckId"?: string; "assignedTruckNumber"?: string; "assignedDispatcherId"?: string; "assignedDispatcherName"?: string; "source"?: string; "requestedPickupDate"?: string; "requestedDeliveryDate"?: string; "notes"?: string; "isHazmat"?: boolean; "hazmatClass"?: string; "unNumber"?: string; "deliveryCostAmount"?: number; "deliveryCostCurrency"?: string; "originAddressLine1"?: string; "originAddressLine2"?: string; "originAddressCity"?: string; "originAddressState"?: string; "originAddressZipCode"?: string; "originAddressCountry"?: string; "originLocationLatitude"?: number; "originLocationLongitude"?: number; "destinationAddressLine1"?: string; "destinationAddressLine2"?: string; "destinationAddressCity"?: string; "destinationAddressState"?: string; "destinationAddressZipCode"?: string; "destinationAddressCountry"?: string; "destinationLocationLatitude"?: number; "destinationLocationLongitude"?: number; "requestedPickupBusinessDate"?: string; "pickupBusinessDateChangeId"?: string; };
export type Location = { "latitude"?: number; "longitude"?: number; };
export type MaintenanceSummaryReport = { "totalLaborCost"?: number; "totalPartsCost"?: number; "totalCost"?: number; "currency"?: string; "recordCount"?: number; "currencyAvailability"?: "AVAILABLE" | "PARTIAL" | "UNAVAILABLE" | "NOT_APPLICABLE"; "currencyAvailabilityReason"?: string; };
export type ManualPayrollBankReconciliationRequest = { "idempotencyKey": string; "caseEventId": string; "bankSource": string; "transactionReference": string; "amount": number; "currency": string; "outcome": string; "counterpartyReference": string; "evidenceReference": string; "reason": string; "occurredAt": string; };
export type ManualShiftRequest = { "checkInAt": string; "checkOutAt": string; "breakMinutes"?: number; "truckId"?: string; "tripId"?: string; "checkInLocation"?: string; "checkOutLocation"?: string; "note"?: string; "timezone"?: string; "reason": string; };
export type MetricDto = { "code"?: string; "value"?: number; "unit"?: string; "numerator"?: number; "denominator"?: number; "availability"?: "AVAILABLE" | "PARTIAL" | "UNAVAILABLE" | "NOT_APPLICABLE"; "basis"?: string; "reason"?: string; };
export type Mileage = { "id"?: string; "policyId"?: string; "truckId"?: string; "tripId"?: string; "completedAt"?: string; "loadedMiles"?: number; "emptyMiles"?: number; "actualMiles"?: number; "source"?: Source; "sourceEventId"?: string; "supersedesId"?: string; "reasonCode"?: string; "reason"?: string; "capturedBy"?: string; "capturedAt"?: string; "normalizedInputHash"?: string; };
export type MonthlyFinancialSummary = { "year"?: number; "month"?: number; "totalRevenue"?: number; "approvedExpenses"?: number; "maintenanceCost"?: number; "knownOperatingCost"?: number; "currency"?: string; "knownOperatingCostAvailability"?: "AVAILABLE" | "PARTIAL" | "UNAVAILABLE" | "NOT_APPLICABLE"; "knownOperatingCostAvailabilityReason"?: string; "maintenanceCurrency"?: string; "maintenanceCurrencyAvailability"?: "AVAILABLE" | "PARTIAL" | "UNAVAILABLE" | "NOT_APPLICABLE"; "maintenanceCurrencyReason"?: string; "mileage"?: MonthlyMileageSummary; };
export type MonthlyMileageSummary = { "loadedMiles"?: number; "deadheadMiles"?: number; "totalMiles"?: number; "completedTripCount"?: number; "excludedTripCount"?: number; "availability"?: "AVAILABLE" | "PARTIAL" | "UNAVAILABLE" | "NOT_APPLICABLE"; "reason"?: string; "basis"?: string; };
export type NoPaymentRequiredRequest = { "reasonCode": string; "reason": string; };
export type NotificationView = { "id"?: string; "title"?: string; "message"?: string; "isRead"?: boolean; "createdDate"?: string; "severity"?: string; "eventType"?: string; };
export type NumericPolicy = { "intermediatePrecision"?: number; "roundingMode"?: "UP" | "DOWN" | "CEILING" | "FLOOR" | "HALF_UP" | "HALF_DOWN" | "HALF_EVEN" | "UNNECESSARY"; "utilityScale"?: number; "weightScale"?: number; "contributionScale"?: number; "scoreScale"?: number; };
export type OptimizationScoringPolicy = { "utilityPolicy"?: PolicyReference; "weightPolicy"?: PolicyReference; "numericPolicy"?: PolicyReference; "curves"?: { [key: string]: Array<Knot>; }; "weights"?: { [key: string]: number; }; "numeric"?: NumericPolicy; };
export type OtdReport = { "totalEligibleLoads"?: number; "onTimeLoads"?: number; "otdPercentage"?: number; "averageDelayMinutes"?: number; };
export type Outcome = { "run"?: Run; "candidates"?: Array<Candidate>; };
export type OverviewRequest = { "loadIds": Array<string>; };
export type PageInfo = { "page"?: number; "size"?: number; "total"?: number; "totalPages"?: number; "hasNext"?: boolean; "hasPrevious"?: boolean; };
export type PagePayrollReconciliationCaseView = { "totalPages"?: number; "totalElements"?: number; "size"?: number; "content"?: Array<PayrollReconciliationCaseView>; "number"?: number; "sort"?: SortObject; "pageable"?: PageableObject; "numberOfElements"?: number; "first"?: boolean; "last"?: boolean; "empty"?: boolean; };
export type PageableObject = { "offset"?: number; "paged"?: boolean; "pageNumber"?: number; "pageSize"?: number; "sort"?: SortObject; "unpaged"?: boolean; };
export type PagedResponseAiDispatchSession = { "items"?: Array<AiDispatchSession>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseAttendanceAdjustmentView = { "items"?: Array<AttendanceAdjustmentView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseContainerView = { "items"?: Array<ContainerView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseCustomerView = { "items"?: Array<CustomerView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseDocumentView = { "items"?: Array<DocumentView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseDriverAccidentView = { "items"?: Array<DriverAccidentView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseDriverAttendanceOverviewRowView = { "items"?: Array<DriverAttendanceOverviewRowView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseDriverBankAccountView = { "items"?: Array<DriverBankAccountView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseDriverCertificationView = { "items"?: Array<DriverCertificationView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseDriverDependentView = { "items"?: Array<DriverDependentView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseDriverEmergencyContactView = { "items"?: Array<DriverEmergencyContactView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseDriverExpiringItemView = { "items"?: Array<DriverExpiringItemView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseDriverHealthCheckView = { "items"?: Array<DriverHealthCheckView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseDriverInsuranceView = { "items"?: Array<DriverInsuranceView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseDriverLicenseView = { "items"?: Array<DriverLicenseView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseDriverViolationView = { "items"?: Array<DriverViolationView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseEmployeeView = { "items"?: Array<EmployeeView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseEmploymentContractView = { "items"?: Array<EmploymentContractView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseInspectionView = { "items"?: Array<InspectionView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseInvoiceView = { "items"?: Array<InvoiceView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseLoadOperationalRiskView = { "items"?: Array<LoadOperationalRiskView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseLoadView = { "items"?: Array<LoadView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseNotificationView = { "items"?: Array<NotificationView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponsePaymentView = { "items"?: Array<PaymentView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseRoleView = { "items"?: Array<RoleView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseRunAuditView = { "items"?: Array<RunAuditView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseTerminalView = { "items"?: Array<TerminalView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseTripView = { "items"?: Array<TripView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PagedResponseTruckView = { "items"?: Array<TruckView>; "totalItems"?: number; "totalPages"?: number; "currentPage"?: number; "pageSize"?: number; "hasNext"?: boolean; };
export type PayPeriod = { "id"?: string; "periodCode"?: string; "startDate"?: string; "endDate"?: string; "paymentDate"?: string; "status"?: string; };
export type Payload = { "capacity"?: Capacity; "qualification"?: Qualification; "forecast"?: Forecast; };
export type PaymentView = { "id"?: string; "status"?: string; "invoiceId"?: string; "invoiceNumber"?: number; "amountAmount"?: number; "amountCurrency"?: string; "description"?: string; "referenceNumber"?: string; "recordedAt"?: string; "billingAddressLine1"?: string; "billingAddressLine2"?: string; "billingAddressCity"?: string; "billingAddressState"?: string; "billingAddressZipCode"?: string; "billingAddressCountry"?: string; };
export type PayrollJurisdiction = { "countryCode"?: string; "subdivisionCode"?: string; "localityCode"?: string; };
export type PayrollPaymentEventView = { "eventId"?: string; "sourceKey"?: string; "status"?: string; "reason"?: string; "payment"?: PayrollPaymentView; };
export type PayrollPaymentView = { "id"?: string; "payrollItemId"?: string; "attemptNumber"?: number; "idempotencyKey"?: string; "paymentMethod"?: string; "status"?: string; "amount"?: number; "currency"?: string; "providerKey"?: string; "providerReference"?: string; "failureCode"?: string; "failureMessage"?: string; "scheduledAt"?: string; "submittedAt"?: string; "succeededAt"?: string; "reconciledAt"?: string; };
export type PayrollPolicy = { "id"?: string; "policyCode"?: string; "jurisdiction"?: PayrollJurisdiction; "workerClassification"?: "EMPLOYEE" | "CONTRACTOR"; "effectiveFrom"?: string; "effectiveTo"?: string; "version"?: number; "active"?: boolean; "currency"?: string; "calculatorKey"?: string; "authoritativeSource"?: string; "configurationJson"?: string; };
export type PayrollReconciliationCaseView = { "caseEventId"?: string; "paymentId"?: string; "paymentStatus"?: string; "sourceKey"?: string; "providerKey"?: string; "outcome"?: string; "amount"?: number; "currency"?: string; "providerReference"?: string; "occurredAt"?: string; "reason"?: string; };
export type PayrollRunView = { "id"?: string; "runNumber"?: string; "payPeriodId"?: string; "currency"?: string; "status"?: string; "validationReason"?: string; "effectiveDate"?: string; "calculatedAt"?: string; "approvedAt"?: string; "lockedAt"?: string; "completedAt"?: string; "completedBy"?: string; "completionSource"?: string; "items"?: Array<Item>; };
export type PayslipView = { "id"?: string; "payrollItemId"?: string; "driverId"?: string; "issuedAt"?: string; "issuedBy"?: string; "snapshotJson"?: string; "pdfUri"?: string; "rendererVersion"?: string; "pdfSha256"?: string; };
export type Period = { "from"?: string; "to"?: string; "businessZoneId"?: string; };
export type PickupBusinessDateProvenance = { "reasonCode": string; "reason": string; "source": string; };
export type Policy = { "policyCode": string; "jurisdiction": PayrollJurisdiction; "workerClassification": "EMPLOYEE" | "CONTRACTOR"; "effectiveFrom": string; "effectiveTo"?: string; "active"?: boolean; "currency": string; "calculatorKey": string; "authoritativeSource": string; "configurationJson": string; };
export type PolicyReference = { "code"?: string; "version"?: number; };
export type PolicySnapshot = { "eligibilitySourcePolicy"?: Policy; "scoringPolicy"?: OptimizationScoringPolicy; };
export type Profile = { "jurisdiction"?: PayrollJurisdiction; "workerClassification": "EMPLOYEE" | "CONTRACTOR"; "effectiveFrom": string; "effectiveTo"?: string; "active"?: boolean; };
export type ProfileView = { "id"?: string; "employeeId"?: string; "jurisdiction"?: PayrollJurisdiction; "workerClassification"?: "EMPLOYEE" | "CONTRACTOR"; "effectiveFrom"?: string; "effectiveTo"?: string; "version"?: number; "active"?: boolean; };
export type ProfitabilityMileageMetrics = { "totalMiles"?: MetricDto; "loadedMiles"?: MetricDto; "emptyMiles"?: MetricDto; "revenuePerTotalMile"?: MetricDto; "costPerTotalMile"?: MetricDto; "breakEvenLoadedRate"?: MetricDto; };
export type Provenance = { "source"?: Source; "context"?: CandidateContext; "evidenceReference"?: string; "evidenceVersion"?: string; "unit"?: string; "observedAt"?: string; "expiresAt"?: string; "maxAgeSeconds"?: number; };
export type Publish = { "code": string; "version"?: number; "membershipStates": { [key: string]: boolean; }; "capacityStates": { [key: string]: boolean; }; "activityStates": { [key: string]: "PRODUCTIVE" | "NON_PRODUCTIVE" | "EXCLUDED" | "UNAVAILABLE"; }; "sources": Array<Source>; "approvalReference": string; };
export type PublishRequest = { "code": string; "version"?: number; "eligibilitySourcePolicy": Policy; "scoringPolicy": OptimizationScoringPolicy; "approvalReference": string; };
export type PublishedPolicy = { "id"?: string; "code"?: string; "version"?: number; "eligibilitySourcePolicy"?: Policy; "scoringPolicy"?: OptimizationScoringPolicy; "approvalReference"?: string; "publishedBy"?: string; "publishedAt"?: string; };
export type Qualification = { "qualifiedDriver"?: boolean; "validLicense"?: boolean; "hazmatDriver"?: boolean; "equipmentMatches"?: boolean; "hazmatTruck"?: boolean; "operational"?: boolean; "maintenanceClear"?: boolean; "hazmatRequired"?: boolean; "effectiveFrom"?: string; "effectiveUntil"?: string; };
export type QualificationRequest = { "qualifiedDriver": boolean; "validLicense": boolean; "hazmatDriver": boolean; "equipmentMatches": boolean; "hazmatTruck": boolean; "operational": boolean; "maintenanceClear": boolean; "hazmatRequired": boolean; "effectiveFrom": string; "effectiveUntil": string; };
export type RateMatchContext = { "customerId"?: string; "contractId"?: string; "contractVersion"?: number; "lane"?: string; "equipment"?: string; "service"?: string; "tier"?: string; "currency"?: string; "pricingDate"?: string; };
export type RateRule = { "ruleId"?: string; "version"?: number; "priority"?: number; "customerId"?: string; "contractId"?: string; "contractVersion"?: number; "lane"?: string; "equipment"?: string; "service"?: string; "tier"?: string; "currency"?: string; "effectiveFrom"?: string; "effectiveTo"?: string; "method"?: "FLAT" | "PER_MILE"; "baseRate"?: number; "linehaulMileageBasis"?: "CONTRACT_MILES" | "PLANNED_LOAD_MILES" | "ACTUAL_LOADED_MILES" | "ACTUAL_ALL_MILES"; "minimumCharge"?: number; "maximumCharge"?: number; "fsc"?: IndexBasedFscPolicy; "roundingPolicyCode"?: string; "roundingPolicyVersion"?: number; "createdBy"?: string; "createdAt"?: string; };
export type RateRuleRequest = { "priority": number; "customerId"?: string; "contractId"?: string; "contractVersion"?: number; "lane"?: string; "equipment"?: string; "service"?: string; "tier"?: string; "currency": string; "effectiveFrom": string; "effectiveTo"?: string; "method": "FLAT" | "PER_MILE"; "baseRate": number; "linehaulMileageBasis"?: "CONTRACT_MILES" | "PLANNED_LOAD_MILES" | "ACTUAL_LOADED_MILES" | "ACTUAL_ALL_MILES"; "minimumCharge"?: number; "maximumCharge"?: number; "fsc"?: IndexBasedFscPolicy; };
export type RatingAcceptRequest = { "idempotencyKey": string; "rating": RatingPreviewRequest; "expectedInputHash": string; "expectedResultHash": string; "supersedesSnapshotId"?: string; "reasonCode"?: string; "reason"?: string; };
export type RatingAccessorialInput = { "chargeId"?: string; "loadId"?: string; "type"?: string; "status"?: string; "quantity"?: number; "unit"?: string; "rate"?: number; "customerAmount"?: number; "currency"?: string; "approvedBy"?: string; "approvedAt"?: string; "sourceVersion"?: number; };
export type RatingContract = { "contractId"?: string; "version"?: number; "customerId"?: string; "currency"?: string; "effectiveFrom"?: string; "effectiveTo"?: string; "createdBy"?: string; "createdAt"?: string; };
export type RatingContractRequest = { "customerId": string; "currency": string; "effectiveFrom": string; "effectiveTo"?: string; };
export type RatingInputs = { "loadId"?: string; "pricingDate"?: RatingPricingDate; "matchContext"?: RateMatchContext; "contextSource"?: string; "rule"?: RateRule; "linehaulMileage"?: ResolvedRatingMileage; "fscMileage"?: ResolvedRatingMileage; "accessorials"?: Array<RatingAccessorialInput>; };
export type RatingLine = { "componentType"?: string; "sourceId"?: string; "description"?: string; "unroundedAmount"?: number; "amount"?: number; "currency"?: string; };
export type RatingPreview = { "inputs"?: RatingInputs; "rawLinehaul"?: number; "boundedLinehaul"?: number; "fuelSurcharge"?: FuelSurchargeResult; "lines"?: Array<RatingLine>; "subtotal"?: number; "currency"?: string; "currencyScale"?: number; "taxAvailability"?: string; "roundingPolicyCode"?: string; "roundingPolicyVersion"?: number; "calculatedAt"?: string; "correlationId"?: string; "inputHash"?: string; "resultHash"?: string; };
export type RatingPreviewRequest = { "contractId"?: string; "contractVersion"?: number; "lane"?: string; "equipment"?: string; "service"?: string; "tier"?: string; "currency": string; "contextSource": string; "linehaulMileageEvidenceId"?: string; "fscMileageEvidenceId"?: string; "accessorialIds": Array<string>; };
export type RatingPricingDate = { "pricingDate"?: string; "pricingDateSource"?: string; "sourceChangeId"?: string; };
export type RatingQuote = { "quoteKind"?: string; "ruleId"?: string; "ruleVersion"?: number; "method"?: "FLAT" | "PER_MILE"; "baseRate"?: number; "minimumCharge"?: number; "maximumCharge"?: number; "pricingDate"?: string; "route"?: Route; "lines"?: Array<RatingLine>; "subtotal"?: number; "currency"?: string; "currencyScale"?: number; "taxAvailability"?: string; "roundingPolicyCode"?: string; "roundingPolicyVersion"?: number; "calculatedAt"?: string; "inputHash"?: string; "resultHash"?: string; };
export type RatingQuoteRequest = { "customerId": string; "pickupDate": string; "currency": string; "contractId"?: string; "contractVersion"?: number; "lane"?: string; "equipment"?: string; "service"?: string; "tier"?: string; "originLatitude": number; "originLongitude": number; "destinationLatitude": number; "destinationLongitude": number; };
export type Rebill = { "generation": GenerateInvoiceRequest; "creditEvidenceIds": Array<string>; "reasonCode": string; "reason": string; };
export type Recalculate = { "idempotencyKey": string; "expectedSnapshotId": string; "reasonCode": string; "reason": string; };
export type ReceivablesAgingReport = { "currency"?: string; "asOf"?: string; "revenueWindow"?: ReportPeriodDto; "outstandingTotal"?: MetricDto; "overdueTotal"?: MetricDto; "dsoDays"?: MetricDto; "buckets"?: Array<AgingBucket>; "invoiceCount"?: number; "invoicesWithoutDueDate"?: number; "invoicesWithStatusPaymentMismatch"?: number; "unresolvedPaymentStatusCount"?: number; "overpaidInvoiceCount"?: number; "completeness"?: ReportCompleteness; };
export type Regenerate = { "expectedSnapshotId": string; "generation": GenerateInvoiceRequest; };
export type RejectAdjustmentRequest = { "reviewNote": string; };
export type RejectExpenseRequest = { "reason": string; };
export type RejectRequest = { "reason": string; };
export type ReorderTripStopsRequest = { "stopIds": Array<string>; "expectedVersion": number; };
export type ReplaceLoadItemsRequest = { "items": Array<LoadItemRequest>; };
export type Report = { "policyId"?: string; "policyCode"?: string; "policyVersion"?: number; "reportingPolicyCode"?: string; "reportingPolicyVersion"?: number; "period"?: Period; "truckIds"?: Array<string>; "coverage"?: Array<Durations>; "utilization"?: MetricDto; "loadedMilesPercent"?: MetricDto; "deadheadPercent"?: MetricDto; "health"?: Array<MetricDto>; "calculatedAt"?: string; };
export type ReportCompleteness = { "sourceRowCounts"?: { [key: string]: number; }; "unavailableMetrics"?: Array<string>; "limitations"?: Array<string>; };
export type ReportPeriodDto = { "from"?: string; "to"?: string; };
export type Request = { "periodCode": string; "startDate": string; "endDate": string; "paymentDate"?: string; };
export type RerunRequest = { "target": string; };
export type RerunResult = { "loadId"?: string; "target"?: string; "gapResult"?: unknown; "dispatchResult"?: RunResult; };
export type ResolveLoadExceptionRequest = { "resolution": string; };
export type ResolvedRatingMileage = { "componentType"?: "LINEHAUL" | "FSC" | "RATE_TIER" | "MINIMUM_CHARGE"; "mileageBasis"?: string; "mileageSourceType"?: string; "sourceReference"?: string; "sourceVersion"?: number; "originalValue"?: number; "originalUnit"?: string; "eligibleMiles"?: number; "evidenceId"?: string; "provenance"?: string; "capturedBy"?: string; "capturedAt"?: string; };
export type ResponseMeta = { "timestamp"?: string; "path"?: string; "requestId"?: string; "pagination"?: PageInfo; };
export type Result = { "ratingSnapshotId"?: string; "forecastCostIds"?: Array<string>; "requiredCategories"?: Array<"FUEL" | "DRIVER" | "TOLL" | "ACCESSORIAL" | "PERMIT">; "costEvidence"?: Array<InputCost>; "currency"?: string; "expectedRevenue"?: number; "expectedVariableCost"?: number; "expectedContributionMargin"?: number; };
export type RiskReason = { "code"?: string; "message"?: string; "exceptionId"?: string; "exceptionType"?: string; "exceptionReason"?: string; "detectedAt"?: string; "dueAt"?: string; };
export type RoleView = { "id"?: string; "name"?: string; "displayName"?: string; "normalizedName"?: string; "claims"?: Array<ClaimView>; };
export type Route = { "provider"?: string; "distanceMeters"?: number; "durationSeconds"?: number; "eligibleMiles"?: number; };
export type RoutePreviewRequest = { "objective"?: "MIN_DURATION" | "MIN_DISTANCE"; "departureAt"?: string; "serviceMinutesPerStop"?: number; "respectTimeWindows"?: boolean; };
export type RoutePreviewView = { "previewFingerprint"?: string; "tripId"?: string; "tripVersion"?: number; "tripStatus"?: string; "status"?: string; "feasible"?: boolean; "optimal"?: boolean; "searchComplete"?: boolean; "solverStatus"?: string; "objective"?: string; "provider"?: string; "providerProfile"?: string; "startSource"?: string; "matrixPoints"?: number; "planningStart"?: string; "capacityLbs"?: number; "capacityEvaluated"?: boolean; "timeWindowsEvaluated"?: boolean; "limitations"?: Array<string>; "currentOrder"?: Array<StopPlan>; "proposedOrder"?: Array<StopPlan>; "totals"?: Totals; "violations"?: Array<ViolationView>; };
export type Run = { "id"?: string; "policyId"?: string; "createdAt"?: string; "planningUntil"?: string; "createdBy"?: string; "idempotencyKey"?: string; "normalizedInputHash"?: string; "requestSnapshot"?: RunRequest; "policySnapshot"?: PolicySnapshot; "calculatedAt"?: string; "durationMillis"?: number; "correlationId"?: string; };
export type RunAuditView = { "id"?: string; "runType"?: string; "status"?: string; "loadId"?: string; "modelName"?: string; "promptVersion"?: string; "inputTokens"?: number; "outputTokens"?: number; "totalTokens"?: number; "estimatedCostUsd"?: number; "latencyMs"?: number; "errorMessage"?: string; "resultSummary"?: string; "createdAt"?: string; };
export type RunRequest = { "idempotencyKey"?: string; "policyId"?: string; "targets"?: Array<Target>; "driverIds"?: Array<string>; "truckIds"?: Array<string>; "sourceSelections"?: Array<SourceSelection>; "tenantScope"?: string; };
export type RunResult = { "sessionId"?: string; "sessionNumber"?: number; "status"?: string; "runStatus"?: string; "resultCode"?: string; "mode"?: string; "rankingSource"?: string; "modelUsed"?: string; "tokensUsed"?: TokenUsage; "estimatedCostUsd"?: number; "summary"?: string; "suggestions"?: Array<Suggestion>; };
export type SchedulePayrollPaymentRequest = { "idempotencyKey": string; "paymentMethod": string; "providerKey"?: string; "destinationReference"?: string; };
export type Scope = { "loadId": string; "tripId": string; "driverId": string; "truckId": string; };
export type Score = { "policy"?: OptimizationScoringPolicy; "components"?: { [key: string]: ComponentResult; }; "finalScore"?: number; };
export type SessionDetail = { "id"?: string; "number"?: number; "mode"?: string; "status"?: string; "triggeredByUserId"?: string; "startedAt"?: string; "completedAt"?: string; "modelUsed"?: string; "decisionCount"?: number; "estimatedCostUsd"?: number; "summary"?: string; "errorMessage"?: string; "decisions"?: Array<Suggestion>; "decisionsPagination"?: PageInfo; };
export type SetPickupBusinessDateRequest = { "requestedPickupBusinessDate": string; "provenance": PickupBusinessDateProvenance; "expectedChangeId"?: string; };
export type SettlementAdjustmentRequest = { "idempotencyKey": string; "reason": string; "lines": Array<Line>; };
export type SettlementLineView = { "id"?: string; "lineType"?: string; "lineClass"?: string; "loadId"?: string; "tripId"?: string; "description"?: string; "quantity"?: number; "unit"?: string; "rate"?: number; "amount"?: number; "currency"?: string; "sourceId"?: string; };
export type SettlementReversalRequest = { "reason": string; };
export type ShipmentCostView = { "id"?: string; "loadId"?: string; "tripId"?: string; "truckId"?: string; "driverId"?: string; "category"?: string; "costBasis"?: string; "status"?: string; "sourceType"?: string; "sourceId"?: string; "allocationMethod"?: string; "quantity"?: number; "unit"?: string; "unitRate"?: number; "amount"?: number; "currency"?: string; "incurredAt"?: string; "verifiedAt"?: string; "verifiedBy"?: string; "approvedAt"?: string; "approvedBy"?: string; "postedAt"?: string; "voidedAt"?: string; "voidedBy"?: string; "voidReason"?: string; "note"?: string; "version"?: number; };
export type SortObject = { "empty"?: boolean; "sorted"?: boolean; "unsorted"?: boolean; };
export type Source = { "type": string; "reference": string; "version": string; "classification": "AUTHORITATIVE_DB" | "TRUSTED_ADAPTER"; };
export type SourceSelection = { "scope": Scope; "capacityInputId": string; "qualificationInputId": string; "forecastInputId": string; };
export type StartBreakRequest = { "breakType": string; "latitude"?: number; "longitude"?: number; "note"?: string; };
export type StopEta = { "stopId"?: string; "loadId"?: string; "type"?: string; "order"?: number; "status"?: string; "etaSource"?: string; "eta"?: string; "appointmentStart"?: string; "appointmentEnd"?: string; "lateMinutes"?: number; "travelSecondsFromPrevious"?: number; "distanceMetersFromPrevious"?: number; };
export type StopPlan = { "stopId"?: string; "type"?: string; "loadId"?: string; "currentStatus"?: string; "currentOrder"?: number; "proposedSequence"?: number; "locked"?: boolean; "eta"?: string; "windowStart"?: string; "windowEnd"?: string; "travelSecondsFromPrevious"?: number; "distanceMetersFromPrevious"?: number; };
export type Suggestion = { "decisionId"?: string; "loadId"?: string; "rank"?: number; "truckId"?: string; "truckNumber"?: string; "driverId"?: string; "driverName"?: string; "score"?: number; "confidence"?: string; "reasoning"?: string; "metrics"?: SuggestionMetric; "status"?: string; };
export type SuggestionMetric = { "deadheadMiles"?: number; "expectedMarginRatio"?: number; "hosRemainingHours"?: number; "onTimeProbability"?: number; };
export type Summary = { "loadId"?: string; "loadNumber"?: number; "hasBlockingGaps"?: boolean; "blockingCount"?: number; "warningCount"?: number; "gaps"?: Array<AiGapView>; "pagination"?: PageInfo; };
export type Supplement = { "sourceId": string; "driverId": string; "lineClass": string; "description": string; "amount": number; };
export type Supplemental = { "generation": GenerateInvoiceRequest; "chargeIds": Array<string>; "reasonCode": string; "reason": string; };
export type Target = { "loadId": string; "tripId": string; "ratingSnapshotId": string; "pickupStopId": string; };
export type TaxAssessment = { "assessment"?: TaxAssessmentRequest; "capturedBy"?: string; "capturedAt"?: string; "inputHash"?: string; };
export type TaxAssessmentRequest = { "assessmentId"?: string; "loadId": string; "customerId": string; "sourceType": string; "sourceReference": string; "jurisdiction": string; "taxableBasis": number; "taxAmount": number; "currency": string; "policyVersion"?: string; "assessedAt"?: string; "assessedBy"?: string; };
export type TaxDecision = { "requirement": string; "reasonCode": string; "reason": string; "sourceReference": string; "assessmentId"?: string; };
export type TenantDefault = { "jurisdiction": PayrollJurisdiction; };
export type TerminalView = { "id"?: string; "name"?: string; "code"?: string; "countryCode"?: string; "type"?: string; "notes"?: string; "addressCity"?: string; "addressCountry"?: string; "addressLine1"?: string; "addressLine2"?: string; "addressState"?: string; "addressZipCode"?: string; "latitude"?: number; "longitude"?: number; "workingHoursOpen"?: string; "workingHoursClose"?: string; "createdAt"?: string; "lastModifiedAt"?: string; };
export type TokenUsage = { "input"?: number; "output"?: number; "total"?: number; "measured"?: boolean; };
export type Totals = { "distanceMeters"?: number; "travelSeconds"?: number; "waitSeconds"?: number; "serviceSeconds"?: number; "estimatedCompletion"?: string; };
export type TransitTimeReport = { "eligibleLoadCount"?: number; "averageTransitMinutes"?: number; };
export type TripDriverAssignmentView = { "id"?: string; "tripId"?: string; "driverId"?: string; "driverName"?: string; "assignmentType"?: string; "assignedAt"?: string; "effectiveFrom"?: string; "effectiveTo"?: string; "plannedMiles"?: number; "actualMiles"?: number; "isActive"?: boolean; };
export type TripEtaView = { "tripId"?: string; "tripStatus"?: string; "computedAt"?: string; "provider"?: string; "providerProfile"?: string; "startSource"?: string; "serviceMinutesPerStop"?: number; "limitations"?: Array<string>; "stops"?: Array<StopEta>; };
export type TripStopPlanView = { "tripId"?: string; "tripVersion"?: number; "stops"?: Array<TripStopView>; };
export type TripStopView = { "id"?: string; "tripId"?: string; "loadId"?: string; "order"?: number; "type"?: string; "status"?: string; "appointmentStart"?: string; "appointmentEnd"?: string; "arrivedAt"?: string; "serviceStartedAt"?: string; "serviceCompletedAt"?: string; "departedAt"?: string; "dwellMinutes"?: number; "addressLine1"?: string; "addressLine2"?: string; "addressCity"?: string; "addressState"?: string; "latitude"?: number; "longitude"?: number; };
export type TripView = { "id"?: string; "version"?: number; "number"?: number; "name"?: string; "totalDistance"?: number; "plannedDistanceMiles"?: number; "actualDistanceMiles"?: number; "loadedMiles"?: number; "emptyMiles"?: number; "status"?: string; "dispatchedAt"?: string; "completedAt"?: string; "cancelledAt"?: string; "createdAt"?: string; "truckId"?: string; "truckNumber"?: string; };
export type TruckProfitabilityReport = { "truckId"?: string; "truckNumber"?: string; "currency"?: string; "loadCount"?: number; "totalRevenue"?: number; "totalCost"?: number; "totalProfit"?: number; "averageMarginPercent"?: number; "totalMiles"?: number; "costPerMile"?: number; "totalMilesMetric"?: MetricDto; "costPerMileMetric"?: MetricDto; "totalProfitMetric"?: MetricDto; "averageMarginMetric"?: MetricDto; "truckAttributionMetric"?: MetricDto; "costClassification"?: CostClassificationSummary; };
export type TruckView = { "id"?: string; "version"?: number; "number"?: string; "type"?: string; "vehicleCapacity"?: number; "status"?: string; "make"?: string; "model"?: string; "year"?: number; "vin"?: string; "licensePlate"?: string; "licensePlateState"?: string; "isHazmatPlacarded"?: boolean; "mainDriverId"?: string; "mainDriverName"?: string; "secondaryDriverId"?: string; "secondaryDriverName"?: string; "adrEquipmentIsAdrCertified"?: boolean; "adrEquipmentAllowedClasses"?: string; "adrEquipmentOrangePlateNumber"?: string; "currentLocationLatitude"?: number; "currentLocationLongitude"?: number; };
export type UpdateDriverAccidentRequest = { "truckId": string; "tripId"?: string; "accidentType": string; "severity": string; "accidentDateTime": string; "latitude": number; "longitude": number; "address"?: string; "description"?: string; "weatherConditions"?: string; "roadConditions"?: string; "anyInjuries": boolean; "numberOfInjuries"?: number; "injuryDescription"?: string; "vehicleDamaged": boolean; "vehicleDamageDescription"?: string; "estimatedDamageCost"?: number; "vehicleDrivable": boolean; "policeReportFiled": boolean; "policeReportNumber"?: string; "insuranceNotified": boolean; "insuranceNotifiedAt"?: string; "insuranceClaimNumber"?: string; "status": string; "documentId"?: string; };
export type UpdateDriverBankAccountRequest = { "bankName": string; "accountNumber": string; "accountHolderName": string; "primary": boolean; "active": boolean; };
export type UpdateDriverCertificationRequest = { "type": string; "name": string; "issuedDate": string; "expiryDate"?: string; "issuer"?: string; "documentId"?: string; "active": boolean; };
export type UpdateDriverDependentRequest = { "fullName": string; "relationship": string; "dateOfBirth"?: string; "nationalIdNumber"?: string; "taxCode"?: string; "deductionStartDate"?: string; "deductionEndDate"?: string; "active": boolean; };
export type UpdateDriverEmergencyContactRequest = { "fullName": string; "relationship": string; "phoneNumber": string; "address"?: string; "primary": boolean; "active": boolean; };
export type UpdateDriverHealthCheckRequest = { "checkedDate": string; "expiryDate": string; "facility": string; "conclusion": string; "documentId"?: string; "active": boolean; };
export type UpdateDriverInsuranceRequest = { "socialInsuranceNumber"?: string; "healthInsuranceCardNumber"?: string; "registeredClinic"?: string; "participationStartDate": string; "participationEndDate"?: string; "socialInsuranceStatus"?: string; "healthInsuranceStatus"?: string; "unemploymentInsuranceStatus"?: string; "insuredSalary"?: number; "healthInsuranceExpiryDate"?: string; "note"?: string; "active": boolean; };
export type UpdateDriverLicenseRequest = { "licenseNumber"?: string; "licenseClass": string; "endorsements"?: string; "issuingCountry": string; "issuingRegion"?: string; "issuedDate": string; "expiryDate": string; "issuedPlace"?: string; "remainingPoints"?: number; "medicalCertificateExpiryDate"?: string; "documentId"?: string; "frontImageDocumentId"?: string; "backImageDocumentId"?: string; "active": boolean; };
export type UpdateDriverOperationalStatusRequest = { "availability": string; "defaultVehicleId"?: string; "lastKnownLatitude"?: number; "lastKnownLongitude"?: number; "lastKnownAt"?: string; "leaveBalanceDays"?: number; };
export type UpdateDriverViolationRequest = { "violationDate": string; "violationType": string; "description": string; "fineAmount"?: number; "fineCurrency"?: string; "tripId"?: string; "documentId"?: string; "resolutionStatus": string; "active": boolean; };
export type UpdateEmploymentContractRequest = { "contractNumber": string; "contractType": string; "signedDate": string; "effectiveDate": string; "expiryDate"?: string; "documentId"?: string; "terminationDate"?: string; "terminationReason"?: string; "active": boolean; };
export type UpdateLoadRequest = { "expectedVersion": number; "name": string; "type": string; "status": string; "distance": number; "isInProximity": boolean; "customerId": string; "assignedTruckId"?: string; "assignedDispatcherId"?: string; "source": string; "requestedPickupDate"?: string; "requestedDeliveryDate"?: string; "notes"?: string; "isHazmat": boolean; "hazmatClass"?: string; "unNumber"?: string; "containerId"?: string; "originTerminalId"?: string; "destinationTerminalId"?: string; "externalSourceProvider"?: string; "externalSourceId"?: string; "externalBrokerReference"?: string; "deliveryCostAmount": number; "deliveryCostCurrency": string; "originAddressLine1": string; "originAddressLine2"?: string; "originAddressCity": string; "originAddressState": string; "originAddressZipCode": string; "originAddressCountry": string; "originLocationLatitude": number; "originLocationLongitude": number; "destinationAddressLine1": string; "destinationAddressLine2"?: string; "destinationAddressCity": string; "destinationAddressState": string; "destinationAddressZipCode": string; "destinationAddressCountry": string; "destinationLocationLatitude": number; "destinationLocationLongitude": number; "requestedPickupBusinessDate"?: string; "requestedPickupDateProvenance"?: PickupBusinessDateProvenance; "weightLbs"?: number; "volumeCuft"?: number; };
export type UpdatePaymentRequest = { "description"?: string | null; "referenceNumber"?: string | null; };
export type UpdateShiftRequest = { "checkInAt": string; "checkOutAt": string; "breakMinutes"?: number; "truckId"?: string; "tripId"?: string; "checkInLocation"?: string; "checkOutLocation"?: string; "note"?: string; "timezone"?: string; "reason": string; "expectedVersion": number; };
export type UpdateTripRequest = { "expectedVersion": number; "name": string; "totalDistance": number; "status": string; "truckId"?: string; };
export type UpdateTruckRequest = { "expectedVersion": number; "number": string; "type": string; "vehicleCapacity": number; "status": string; "make"?: string; "model"?: string; "year"?: number; "vin"?: string; "licensePlate"?: string; "licensePlateState"?: string; "isHazmatPlacarded": boolean; "mainDriverId"?: string; "secondaryDriverId"?: string; "adrEquipmentIsAdrCertified"?: boolean; "adrEquipmentAllowedClasses"?: string; "adrEquipmentOrangePlateNumber"?: string; };
export type UpsertDriverProfileRequest = { "dateOfBirth"?: string; "gender"?: string; "nationality"?: string; "maritalStatus"?: string; "educationLevel"?: string; "nationalIdNumber"?: string; "nationalIdIssuedDate"?: string; "nationalIdIssuedPlace"?: string; "personalTaxCode"?: string; "avatarUrl"?: string; "permanentAddress"?: string; "temporaryAddress"?: string; "hometown"?: string; };
export type ValidationRequest = { "reason": string; };
export type ViolationView = { "code"?: string; "stopId"?: string; "message"?: string; };
export type VoidShiftRequest = { "reason": string; };
export type Weight = { "originalValue"?: number; "originalUnit"?: string; "normalizedPounds"?: number; };
export type WeightRequest = { "value": number; "unit": string; };
export type ZeroCostEvidence = { "reasonCode"?: string; "reason"?: string; "confirmedBy"?: string; "confirmedAt"?: string; };
export const resourceMutationContracts = {
  "customers": {
    "createFields": [
      "name",
      "email",
      "phone",
      "status",
      "notes",
      "taxId",
      "isVatExempt",
      "addressLine1",
      "addressLine2",
      "addressCity",
      "addressState",
      "addressZipCode",
      "addressCountry",
      "paymentTermsDays",
      "defaultCurrency",
      "code",
      "contactName",
      "contactPhone"
    ],
    "updateFields": [
      "name",
      "email",
      "phone",
      "status",
      "notes",
      "taxId",
      "isVatExempt",
      "addressLine1",
      "addressLine2",
      "addressCity",
      "addressState",
      "addressZipCode",
      "addressCountry",
      "paymentTermsDays",
      "defaultCurrency",
      "code",
      "contactName",
      "contactPhone"
    ],
    "requiredCreate": [
      "isVatExempt",
      "name",
      "status"
    ],
    "requiredUpdate": [
      "isVatExempt",
      "name",
      "status"
    ],
    "versioned": false
  },
  "employees": {
    "createFields": [
      "email",
      "firstName",
      "lastName",
      "phoneNumber",
      "salaryType",
      "status",
      "joinedDate",
      "roleId",
      "salaryAmount",
      "salaryCurrency",
      "addressLine1",
      "addressLine2",
      "addressCity",
      "addressState",
      "addressZipCode",
      "addressCountry"
    ],
    "updateFields": [
      "email",
      "firstName",
      "lastName",
      "phoneNumber",
      "salaryType",
      "status",
      "joinedDate",
      "roleId",
      "salaryAmount",
      "salaryCurrency",
      "addressLine1",
      "addressLine2",
      "addressCity",
      "addressState",
      "addressZipCode",
      "addressCountry"
    ],
    "requiredCreate": [
      "email",
      "firstName",
      "joinedDate",
      "lastName",
      "salaryAmount",
      "salaryCurrency",
      "salaryType",
      "status"
    ],
    "requiredUpdate": [
      "email",
      "firstName",
      "joinedDate",
      "lastName",
      "salaryAmount",
      "salaryCurrency",
      "salaryType",
      "status"
    ],
    "versioned": false
  },
  "trucks": {
    "createFields": [
      "number",
      "type",
      "vehicleCapacity",
      "status",
      "make",
      "model",
      "year",
      "vin",
      "licensePlate",
      "licensePlateState",
      "isHazmatPlacarded",
      "mainDriverId",
      "secondaryDriverId",
      "adrEquipmentIsAdrCertified",
      "adrEquipmentAllowedClasses",
      "adrEquipmentOrangePlateNumber"
    ],
    "updateFields": [
      "expectedVersion",
      "number",
      "type",
      "vehicleCapacity",
      "status",
      "make",
      "model",
      "year",
      "vin",
      "licensePlate",
      "licensePlateState",
      "isHazmatPlacarded",
      "mainDriverId",
      "secondaryDriverId",
      "adrEquipmentIsAdrCertified",
      "adrEquipmentAllowedClasses",
      "adrEquipmentOrangePlateNumber"
    ],
    "requiredCreate": [
      "isHazmatPlacarded",
      "number",
      "status",
      "type",
      "vehicleCapacity"
    ],
    "requiredUpdate": [
      "expectedVersion",
      "isHazmatPlacarded",
      "number",
      "status",
      "type",
      "vehicleCapacity"
    ],
    "versioned": true
  },
  "loads": {
    "createFields": [
      "name",
      "type",
      "status",
      "distance",
      "isInProximity",
      "customerId",
      "assignedTruckId",
      "assignedDispatcherId",
      "source",
      "requestedPickupDate",
      "requestedDeliveryDate",
      "notes",
      "isHazmat",
      "hazmatClass",
      "unNumber",
      "containerId",
      "originTerminalId",
      "destinationTerminalId",
      "externalSourceProvider",
      "externalSourceId",
      "externalBrokerReference",
      "deliveryCostAmount",
      "deliveryCostCurrency",
      "originAddressLine1",
      "originAddressLine2",
      "originAddressCity",
      "originAddressState",
      "originAddressZipCode",
      "originAddressCountry",
      "originLocationLatitude",
      "originLocationLongitude",
      "destinationAddressLine1",
      "destinationAddressLine2",
      "destinationAddressCity",
      "destinationAddressState",
      "destinationAddressZipCode",
      "destinationAddressCountry",
      "destinationLocationLatitude",
      "destinationLocationLongitude",
      "requestedPickupBusinessDate",
      "requestedPickupDateProvenance",
      "weightLbs",
      "volumeCuft",
      "pricing"
    ],
    "updateFields": [
      "expectedVersion",
      "name",
      "type",
      "status",
      "distance",
      "isInProximity",
      "customerId",
      "assignedTruckId",
      "assignedDispatcherId",
      "source",
      "requestedPickupDate",
      "requestedDeliveryDate",
      "notes",
      "isHazmat",
      "hazmatClass",
      "unNumber",
      "containerId",
      "originTerminalId",
      "destinationTerminalId",
      "externalSourceProvider",
      "externalSourceId",
      "externalBrokerReference",
      "deliveryCostAmount",
      "deliveryCostCurrency",
      "originAddressLine1",
      "originAddressLine2",
      "originAddressCity",
      "originAddressState",
      "originAddressZipCode",
      "originAddressCountry",
      "originLocationLatitude",
      "originLocationLongitude",
      "destinationAddressLine1",
      "destinationAddressLine2",
      "destinationAddressCity",
      "destinationAddressState",
      "destinationAddressZipCode",
      "destinationAddressCountry",
      "destinationLocationLatitude",
      "destinationLocationLongitude",
      "requestedPickupBusinessDate",
      "requestedPickupDateProvenance",
      "weightLbs",
      "volumeCuft"
    ],
    "requiredCreate": [
      "customerId",
      "deliveryCostAmount",
      "deliveryCostCurrency",
      "destinationAddressCity",
      "destinationAddressCountry",
      "destinationAddressLine1",
      "destinationAddressState",
      "destinationAddressZipCode",
      "destinationLocationLatitude",
      "destinationLocationLongitude",
      "distance",
      "isHazmat",
      "isInProximity",
      "name",
      "originAddressCity",
      "originAddressCountry",
      "originAddressLine1",
      "originAddressState",
      "originAddressZipCode",
      "originLocationLatitude",
      "originLocationLongitude",
      "source",
      "status",
      "type"
    ],
    "requiredUpdate": [
      "customerId",
      "deliveryCostAmount",
      "deliveryCostCurrency",
      "destinationAddressCity",
      "destinationAddressCountry",
      "destinationAddressLine1",
      "destinationAddressState",
      "destinationAddressZipCode",
      "destinationLocationLatitude",
      "destinationLocationLongitude",
      "distance",
      "expectedVersion",
      "isHazmat",
      "isInProximity",
      "name",
      "originAddressCity",
      "originAddressCountry",
      "originAddressLine1",
      "originAddressState",
      "originAddressZipCode",
      "originLocationLatitude",
      "originLocationLongitude",
      "source",
      "status",
      "type"
    ],
    "versioned": true
  },
  "trips": {
    "createFields": [
      "name",
      "totalDistance",
      "status",
      "truckId"
    ],
    "updateFields": [
      "expectedVersion",
      "name",
      "totalDistance",
      "status",
      "truckId"
    ],
    "requiredCreate": [
      "name",
      "status",
      "totalDistance"
    ],
    "requiredUpdate": [
      "expectedVersion",
      "name",
      "status",
      "totalDistance"
    ],
    "versioned": true
  },
  "invoices": {
    "createFields": [
      "type",
      "status",
      "taxBehavior",
      "notes",
      "dueDate",
      "loadId",
      "customerId",
      "subtotalAmount",
      "subtotalCurrency",
      "taxTotalAmount",
      "taxTotalCurrency",
      "totalAmount",
      "totalCurrency"
    ],
    "updateFields": [
      "type",
      "status",
      "taxBehavior",
      "notes",
      "dueDate",
      "loadId",
      "customerId",
      "subtotalAmount",
      "subtotalCurrency",
      "taxTotalAmount",
      "taxTotalCurrency",
      "totalAmount",
      "totalCurrency"
    ],
    "requiredCreate": [
      "status",
      "subtotalAmount",
      "subtotalCurrency",
      "taxTotalAmount",
      "taxTotalCurrency",
      "type"
    ],
    "requiredUpdate": [
      "status",
      "subtotalAmount",
      "subtotalCurrency",
      "taxTotalAmount",
      "taxTotalCurrency",
      "type"
    ],
    "versioned": false
  },
  "roles": {
    "createFields": [
      "name",
      "displayName",
      "claims"
    ],
    "updateFields": [
      "name",
      "displayName",
      "claims"
    ],
    "requiredCreate": [
      "claims",
      "name"
    ],
    "requiredUpdate": [
      "claims",
      "name"
    ],
    "versioned": false
  }
} as const;


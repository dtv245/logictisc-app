import type {
  DriverAvailability,
  DriverCertificationView,
  EmploymentContractView,
} from "@/types/drivers/driver-profile.types";

export interface UpsertDriverProfileRequest {
  dateOfBirth?: string | null;
  gender?: string | null;
  nationality?: string | null;
  maritalStatus?: string | null;
  educationLevel?: string | null;
  nationalIdNumber?: string | null;
  nationalIdIssuedDate?: string | null;
  nationalIdIssuedPlace?: string | null;
  personalTaxCode?: string | null;
  avatarUrl?: string | null;
  permanentAddress?: string | null;
  temporaryAddress?: string | null;
  hometown?: string | null;
}

export interface CreateDriverEmergencyContactRequest {
  fullName: string;
  relationship: string;
  phoneNumber: string;
  address?: string | null;
  primary: boolean;
}

export interface UpdateDriverEmergencyContactRequest extends CreateDriverEmergencyContactRequest { active: boolean }

export interface CreateDriverLicenseRequest {
  licenseNumber: string;
  licenseClass: string;
  endorsements?: string | null;
  issuingCountry: string;
  issuingRegion?: string | null;
  issuedDate: string;
  expiryDate: string;
  issuedPlace?: string | null;
  remainingPoints?: number | null;
  medicalCertificateExpiryDate?: string | null;
  documentId?: string | null;
  frontImageDocumentId?: string | null;
  backImageDocumentId?: string | null;
}

export interface UpdateDriverLicenseRequest extends CreateDriverLicenseRequest { active: boolean }

export interface CreateDriverHealthCheckRequest {
  checkedDate: string;
  expiryDate: string;
  facility: string;
  conclusion: "FIT" | "UNFIT";
  documentId?: string | null;
}

export interface UpdateDriverHealthCheckRequest extends CreateDriverHealthCheckRequest { active: boolean }

export interface CreateDriverCertificationRequest {
  type: DriverCertificationView["type"];
  name: string;
  issuedDate: string;
  expiryDate?: string | null;
  issuer?: string | null;
  documentId?: string | null;
}

export interface UpdateDriverCertificationRequest extends CreateDriverCertificationRequest { active: boolean }

export interface CreateEmploymentContractRequest {
  contractNumber: string;
  contractType: EmploymentContractView["contractType"];
  signedDate: string;
  effectiveDate: string;
  expiryDate?: string | null;
  documentId?: string | null;
  terminationDate?: string | null;
  terminationReason?: string | null;
}

export interface UpdateEmploymentContractRequest extends CreateEmploymentContractRequest { active: boolean }

export interface CreateDriverInsuranceRequest {
  socialInsuranceNumber?: string | null;
  healthInsuranceCardNumber?: string | null;
  registeredClinic?: string | null;
  participationStartDate: string;
  participationEndDate?: string | null;
  socialInsuranceStatus?: string | null;
  healthInsuranceStatus?: string | null;
  unemploymentInsuranceStatus?: string | null;
  insuredSalary?: number | string | null;
  healthInsuranceExpiryDate?: string | null;
  note?: string | null;
}

export interface UpdateDriverInsuranceRequest extends CreateDriverInsuranceRequest { active: boolean }

export interface CreateDriverDependentRequest {
  fullName: string;
  relationship: string;
  dateOfBirth?: string | null;
  nationalIdNumber?: string | null;
  taxCode?: string | null;
  deductionStartDate?: string | null;
  deductionEndDate?: string | null;
}

export interface UpdateDriverDependentRequest extends CreateDriverDependentRequest { active: boolean }

export interface CreateDriverBankAccountRequest {
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
  primary: boolean;
}

export interface UpdateDriverBankAccountRequest extends CreateDriverBankAccountRequest { active: boolean }

export interface UpdateDriverOperationalStatusRequest {
  availability: DriverAvailability;
  defaultVehicleId?: string | null;
  lastKnownLatitude?: number | string | null;
  lastKnownLongitude?: number | string | null;
  lastKnownAt?: string | null;
  leaveBalanceDays?: number | string | null;
}

export interface CreateDriverViolationRequest {
  violationDate: string;
  violationType: string;
  description: string;
  fineAmount?: number | string | null;
  fineCurrency?: string | null;
  tripId?: string | null;
  documentId?: string | null;
  resolutionStatus?: string | null;
}

export interface UpdateDriverViolationRequest extends CreateDriverViolationRequest {
  resolutionStatus: string;
  active: boolean;
}

export interface CreateDriverAccidentRequest {
  truckId: string;
  tripId?: string | null;
  accidentType: string;
  severity: string;
  accidentDateTime: string;
  latitude: number | string;
  longitude: number | string;
  address?: string | null;
  description?: string | null;
  weatherConditions?: string | null;
  roadConditions?: string | null;
  anyInjuries: boolean;
  numberOfInjuries?: number | null;
  injuryDescription?: string | null;
  vehicleDamaged: boolean;
  vehicleDamageDescription?: string | null;
  estimatedDamageCost?: number | string | null;
  vehicleDrivable: boolean;
  policeReportFiled: boolean;
  policeReportNumber?: string | null;
  insuranceNotified: boolean;
  insuranceNotifiedAt?: string | null;
  insuranceClaimNumber?: string | null;
  status?: string | null;
  documentId?: string | null;
}

export interface UpdateDriverAccidentRequest extends Omit<CreateDriverAccidentRequest, "status"> { status: string }

export interface DriverRecordCreateRequestMap {
  "emergency-contacts": CreateDriverEmergencyContactRequest;
  licenses: CreateDriverLicenseRequest;
  "health-checks": CreateDriverHealthCheckRequest;
  certifications: CreateDriverCertificationRequest;
  contracts: CreateEmploymentContractRequest;
  insurances: CreateDriverInsuranceRequest;
  dependents: CreateDriverDependentRequest;
  "bank-accounts": CreateDriverBankAccountRequest;
  violations: CreateDriverViolationRequest;
  accidents: CreateDriverAccidentRequest;
}

export interface DriverRecordUpdateRequestMap {
  "emergency-contacts": UpdateDriverEmergencyContactRequest;
  licenses: UpdateDriverLicenseRequest;
  "health-checks": UpdateDriverHealthCheckRequest;
  certifications: UpdateDriverCertificationRequest;
  contracts: UpdateEmploymentContractRequest;
  insurances: UpdateDriverInsuranceRequest;
  dependents: UpdateDriverDependentRequest;
  "bank-accounts": UpdateDriverBankAccountRequest;
  violations: UpdateDriverViolationRequest;
  accidents: UpdateDriverAccidentRequest;
}

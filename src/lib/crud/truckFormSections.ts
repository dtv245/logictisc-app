/** Các nhóm trường của form xe tải. */
import type { ResourceFormSection } from "@/types/crud/resourceForm.types";
import { nextYear } from "@/lib/crud/resourceFormFields";

export const TRUCK_TYPES = [
  "SEMI_TRUCK",
  "FLATBED",
  "BOX_TRUCK",
  "TANKER",
  "REEFER",
] as const;

export const TRUCK_STATUSES = [
  "available",
  "in_use",
  "maintenance",
  "out_of_service",
] as const;

export const ADR_CLASSES = [
  "CLASS_1",
  "CLASS_2",
  "CLASS_3",
  "CLASS_4",
  "CLASS_5",
  "CLASS_6",
  "CLASS_7",
  "CLASS_8",
  "CLASS_9",
] as const;

export const truckSections: readonly ResourceFormSection[] = [
  {
    key: "identification",
    titleKey: "forms.sections.trucks.identification",
    descriptionKey: "forms.sections.trucks.identificationDesc",
    collapsible: false,
    fields: [
      {
        control: "text",
        name: "number",
        required: true,
        span: 2,
        component: "input",
        placeholderKey: "forms.placeholders.truckNumber",
      },
      {
        control: "text",
        name: "licensePlate",
        span: 1,
        component: "input",
        placeholderKey: "forms.placeholders.licensePlate",
      },
      {
        control: "text",
        name: "licensePlateState",
        span: 1,
        component: "input",
        placeholderKey: "forms.placeholders.licensePlateState",
      },
      {
        control: "text",
        name: "vin",
        span: 2,
        uppercase: true,
        maxLength: 17,
        component: "input",
        helperTextKey: "forms.helper.vin",
        placeholderKey: "forms.placeholders.vin",
      },
    ],
  },
  {
    key: "specs",
    titleKey: "forms.sections.trucks.specs",
    descriptionKey: "forms.sections.trucks.specsDesc",
    collapsible: false,
    fields: [
      {
        control: "select",
        name: "type",
        required: true,
        span: 1,
        component: "select",
        options: TRUCK_TYPES,
        defaultValue: "SEMI_TRUCK",
      },
      {
        control: "select",
        name: "status",
        required: true,
        span: 1,
        component: "select",
        options: TRUCK_STATUSES,
        defaultValue: "available",
      },
      {
        control: "number",
        name: "vehicleCapacity",
        required: true,
        min: 0,
        span: 1,
        component: "number",
        unit: "kg",
        placeholderKey: "forms.placeholders.vehicleCapacity",
      },
      {
        control: "number",
        name: "year",
        min: 1900,
        max: nextYear,
        span: 1,
        component: "number",
        placeholderKey: "forms.placeholders.year",
      },
      {
        control: "text",
        name: "make",
        span: 1,
        component: "input",
        placeholderKey: "forms.placeholders.make",
      },
      {
        control: "text",
        name: "model",
        span: 1,
        component: "input",
        placeholderKey: "forms.placeholders.model",
      },
    ],
  },
  {
    key: "drivers",
    titleKey: "forms.sections.trucks.drivers",
    descriptionKey: "forms.sections.trucks.driversDesc",
    collapsible: false,
    fields: [
      {
        control: "relation",
        name: "mainDriverId",
        relationResource: "drivers",
        span: 2,
        component: "entityPicker",
        relationLabelFormat: (r) =>
          r.firstName ? `${r.firstName} ${r.lastName ?? ""} (${r.email ?? r.id})` : (r.email || r.id),
      },
      {
        control: "relation",
        name: "secondaryDriverId",
        relationResource: "drivers",
        span: 2,
        component: "entityPicker",
        relationLabelFormat: (r) =>
          r.firstName ? `${r.firstName} ${r.lastName ?? ""} (${r.email ?? r.id})` : (r.email || r.id),
      },
    ],
  },
  {
    key: "hazmatAdr",
    titleKey: "forms.sections.trucks.hazmatAdr",
    descriptionKey: "forms.sections.trucks.hazmatAdrDesc",
    collapsible: true,
    defaultCollapsed: true,
    fields: [
      {
        control: "boolean",
        name: "isHazmatPlacarded",
        span: 1,
        component: "switch",
        helperTextKey: "forms.helper.isHazmatPlacarded",
      },
      {
        control: "boolean",
        name: "adrEquipmentIsAdrCertified",
        span: 1,
        component: "switch",
        helperTextKey: "forms.helper.adrEquipmentIsAdrCertified",
      },
      {
        control: "text",
        name: "adrEquipmentAllowedClasses",
        span: 2,
        component: "multiSelect",
        options: ADR_CLASSES,
        helperTextKey: "forms.helper.adrEquipmentAllowedClasses",
        dependsOn: {
          field: "adrEquipmentIsAdrCertified",
          value: true,
          resetOnHide: true,
        },
      },
      {
        control: "text",
        name: "adrEquipmentOrangePlateNumber",
        span: 2,
        component: "input",
        helperTextKey: "forms.helper.adrEquipmentOrangePlateNumber",
        placeholderKey: "forms.placeholders.adrEquipmentOrangePlateNumber",
        dependsOn: {
          field: "adrEquipmentIsAdrCertified",
          value: true,
          resetOnHide: true,
        },
      },
    ],
  },
];

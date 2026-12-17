/**
 * Tập trung Refine resource registry và route-component mapping.
 */

import type { IResourceItem } from "@refinedev/core";
import type { ComponentType } from "react";

import { routes } from "@/constants/routes";
import {
  AccidentCreate,
  AccidentEdit,
  AccidentList,
  accidentsResource,
  AccidentShow,
} from "@/pages/accidents";
import {
  ContainerCreate,
  ContainerEdit,
  ContainerList,
  containersResource,
  ContainerShow,
} from "@/pages/containers";
import {
  CustomerCreate,
  CustomerEdit,
  CustomerList,
  customersResource,
  CustomerShow,
} from "@/pages/customers";
import {
  DocumentCreate,
  DocumentEdit,
  DocumentList,
  documentsResource,
  DocumentShow,
} from "@/pages/documents";
import {
  DvirCreate,
  DvirEdit,
  DvirList,
  dvirResource,
  DvirShow,
} from "@/pages/dvir";
import {
  employeesResource,
} from "@/pages/employees";
import DriverCreate from "@/pages/drivers/create";
import DriverEdit from "@/pages/drivers/edit";
import { DriverDirectoryPage } from "@/pages/drivers/DriverDirectoryPage";
import { DriverExpiringPage } from "@/pages/drivers/DriverExpiringPage";
import { DriverPayrollProfilePage } from "@/pages/drivers/DriverProfilePage";
import { DriverDetailPage } from "@/pages/drivers/DriverDetailPage";
import { DriverAttendancePage } from "@/pages/drivers/DriverAttendancePage";
import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import {
  HosEldCreate,
  HosEldEdit,
  HosEldList,
  hosEldResource,
  HosEldShow,
} from "@/pages/hos-eld";
import {
  InvoiceCreate,
  InvoiceEdit,
  InvoiceList,
  invoicesResource,
  InvoiceShow,
} from "@/pages/invoices";
import {
  LoadBoardCreate,
  LoadBoardEdit,
  LoadBoardList,
  loadBoardResource,
  LoadBoardShow,
} from "@/pages/load-board";
import {
  LoadCreate,
  LoadEdit,
  LoadList,
  loadsResource,
  LoadShow,
} from "@/pages/loads";
import {
  MaintenanceCreate,
  MaintenanceEdit,
  MaintenanceList,
  maintenanceResource,
  MaintenanceShow,
} from "@/pages/maintenance";
import {
  NotificationCreate,
  NotificationEdit,
  NotificationList,
  notificationsResource,
  NotificationShow,
} from "@/pages/notifications";
import {
  PaymentCreate,
  PaymentEdit,
  PaymentList,
  paymentsResource,
  PaymentShow,
} from "@/pages/payments";
import {
  ProductCreate,
  ProductEdit,
  ProductList,
  productsResource,
  ProductShow,
} from "@/pages/products";
import {
  TerminalCreate,
  TerminalEdit,
  TerminalList,
  terminalsResource,
  TerminalShow,
} from "@/pages/terminals";
import {
  TripCreate,
  TripEdit,
  TripList,
  tripsResource,
  TripShow,
} from "@/pages/trips";
import {
  TruckCreate,
  TruckEdit,
  TruckList,
  trucksResource,
  TruckShow,
} from "@/pages/trucks";
import { driversResource } from "@/resources/drivers.resource";

interface CrudPageRoutes {
  create: string;
  edit: string;
  list: string;
  show: string;
}

interface CrudPageComponents {
  Create: ComponentType;
  Edit: ComponentType;
  List: ComponentType;
  Show: ComponentType;
}

export interface ResourcePageRoute {
  action: "create" | "edit" | "list" | "show" | "DRIVER_PROFILE_SELF_VIEW" | "DRIVER_PAYROLL_PROFILE_VIEW" | "ATTENDANCE_VIEW";
  component: ComponentType;
  path: string;
  resource: string;
}

const createResourcePageRoutes = (
  resourceRoutes: CrudPageRoutes,
  components: CrudPageComponents,
): ResourcePageRoute[] => [
  {
    action: "list",
    component: components.List,
    path: resourceRoutes.list,
    resource: resourceRoutes.list.split("/").filter(Boolean)[0] ?? "",
  },
  {
    action: "create",
    component: components.Create,
    path: resourceRoutes.create,
    resource: resourceRoutes.list.split("/").filter(Boolean)[0] ?? "",
  },
  {
    action: "edit",
    component: components.Edit,
    path: resourceRoutes.edit,
    resource: resourceRoutes.list.split("/").filter(Boolean)[0] ?? "",
  },
  {
    action: "show",
    component: components.Show,
    path: resourceRoutes.show,
    resource: resourceRoutes.list.split("/").filter(Boolean)[0] ?? "",
  },
];

export const appResources: IResourceItem[] = [
  loadsResource,
  loadsResource,
  trucksResource,
  tripsResource,
  driversResource,
  employeesResource,
  customersResource,
  invoicesResource,
  paymentsResource,
  maintenanceResource,
  hosEldResource,
  accidentsResource,
  dvirResource,
  documentsResource,
  notificationsResource,
  terminalsResource,
  containersResource,
  loadBoardResource,
  productsResource,
];

export const appResourcePageRoutes: ResourcePageRoute[] = [
  ...createResourcePageRoutes(routes.resources.loads, {
    Create: LoadCreate, Edit: LoadEdit, List: LoadList, Show: LoadShow,
  }),
  ...createResourcePageRoutes(routes.resources.trucks, {
    Create: TruckCreate, Edit: TruckEdit, List: TruckList, Show: TruckShow,
  }),
  ...createResourcePageRoutes(routes.resources.trips, {
    Create: TripCreate, Edit: TripEdit, List: TripList, Show: TripShow,
  }),
  ...createResourcePageRoutes(routes.resources.drivers, {
    Create: DriverCreate, Edit: DriverEdit, List: DriverDirectoryPage, Show: DriverDetailPage,
  }),
  { action: "show", component: DriverDetailPage, path: "/drivers/:id", resource: "drivers" },
  { action: "list", component: DriverExpiringPage, path: driverProfileRoutes.expiring, resource: "drivers" },
  { action: "ATTENDANCE_VIEW", component: DriverAttendancePage, path: driverProfileRoutes.attendance, resource: "drivers" },
  { action: "DRIVER_PAYROLL_PROFILE_VIEW", component: DriverPayrollProfilePage, path: driverProfileRoutes.payrollProfile, resource: "drivers" },
  // D-02: DriverSelfProfilePage (/profile/driver) tạm ẩn, chờ chốt luồng tài xế tự đăng nhập.
  ...createResourcePageRoutes(routes.resources.customers, {
    Create: CustomerCreate, Edit: CustomerEdit, List: CustomerList, Show: CustomerShow,
  }),
  ...createResourcePageRoutes(routes.resources.invoices, {
    Create: InvoiceCreate, Edit: InvoiceEdit, List: InvoiceList, Show: InvoiceShow,
  }),
  ...createResourcePageRoutes(routes.resources.payments, {
    Create: PaymentCreate, Edit: PaymentEdit, List: PaymentList, Show: PaymentShow,
  }),
  ...createResourcePageRoutes(routes.resources.maintenance, {
    Create: MaintenanceCreate, Edit: MaintenanceEdit, List: MaintenanceList, Show: MaintenanceShow,
  }),
  ...createResourcePageRoutes(routes.resources.hosEld, {
    Create: HosEldCreate, Edit: HosEldEdit, List: HosEldList, Show: HosEldShow,
  }),
  ...createResourcePageRoutes(routes.resources.accidents, {
    Create: AccidentCreate, Edit: AccidentEdit, List: AccidentList, Show: AccidentShow,
  }),
  ...createResourcePageRoutes(routes.resources.dvir, {
    Create: DvirCreate, Edit: DvirEdit, List: DvirList, Show: DvirShow,
  }),
  ...createResourcePageRoutes(routes.resources.documents, {
    Create: DocumentCreate, Edit: DocumentEdit, List: DocumentList, Show: DocumentShow,
  }),
  ...createResourcePageRoutes(routes.resources.notifications, {
    Create: NotificationCreate, Edit: NotificationEdit, List: NotificationList, Show: NotificationShow,
  }),
  ...createResourcePageRoutes(routes.resources.terminals, {
    Create: TerminalCreate, Edit: TerminalEdit, List: TerminalList, Show: TerminalShow,
  }),
  ...createResourcePageRoutes(routes.resources.containers, {
    Create: ContainerCreate, Edit: ContainerEdit, List: ContainerList, Show: ContainerShow,
  }),
  ...createResourcePageRoutes(routes.resources.loadBoard, {
    Create: LoadBoardCreate, Edit: LoadBoardEdit, List: LoadBoardList, Show: LoadBoardShow,
  }),
  ...createResourcePageRoutes(routes.resources.products, {
    Create: ProductCreate, Edit: ProductEdit, List: ProductList, Show: ProductShow,
  }),
];

export {
  DriverPayPolicyList,
  DriverPayPolicyShow,
  SettlementList,
} from "@/pages/settlements";

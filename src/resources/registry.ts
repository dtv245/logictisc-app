/**
 * Tập trung Refine resource registry và route-component mapping.
 */

import type { IResourceItem } from "@refinedev/core";
import type { ComponentType } from "react";

import { routes } from "@/constants/routes";
import { AccidentList } from "@/pages/accidents/list";
import { accidentsResource } from "@/resources/accidents.resource";
import { AccidentShow } from "@/pages/accidents/show";
import { ContainerList } from "@/pages/containers/list";
import { containersResource } from "@/resources/containers.resource";
import { ContainerShow } from "@/pages/containers/show";
import { CustomerCreate } from "@/pages/customers/create";
import { CustomerEdit } from "@/pages/customers/edit";
import { CustomerList } from "@/pages/customers/list";
import { customersResource } from "@/resources/customers.resource";
import { CustomerShow } from "@/pages/customers/show";
import { DocumentList } from "@/pages/documents/list";
import { documentsResource } from "@/resources/documents.resource";
import { DocumentShow } from "@/pages/documents/show";
import { DvirList } from "@/pages/dvir/list";
import { dvirResource } from "@/resources/dvir.resource";
import { DvirShow } from "@/pages/dvir/show";
import { employeesResource } from "@/resources/employees.resource";
import { DriverCreate } from "@/pages/drivers/create";
import { DriverEdit } from "@/pages/drivers/edit";
import { DriverDirectoryPage } from "@/pages/drivers/DriverDirectoryPage";
import { DriverExpiringPage } from "@/pages/drivers/DriverExpiringPage";
import { DriverPayrollProfilePage } from "@/pages/drivers/DriverProfilePage";
import { DriverDetailPage } from "@/pages/drivers/DriverDetailPage";
import { DriverAttendancePage } from "@/pages/drivers/DriverAttendancePage";
import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { HosEldList } from "@/pages/hos-eld/list";
import { hosEldResource } from "@/resources/hos-eld.resource";
import { HosEldShow } from "@/pages/hos-eld/show";
import { InvoiceCreate } from "@/pages/invoices/create";
import { InvoiceEdit } from "@/pages/invoices/edit";
import { InvoiceList } from "@/pages/invoices/list";
import { invoicesResource } from "@/resources/invoices.resource";
import { InvoiceShow } from "@/pages/invoices/show";
import { LoadBoardList } from "@/pages/load-board/list";
import { loadBoardResource } from "@/resources/load-board.resource";
import { LoadBoardShow } from "@/pages/load-board/show";
import { LoadCreate } from "@/pages/loads/create";
import { LoadEdit } from "@/pages/loads/edit";
import { LoadList } from "@/pages/loads/list";
import { loadsResource } from "@/resources/loads.resource";
import { LoadShow } from "@/pages/loads/show";
import { MaintenanceList } from "@/pages/maintenance/list";
import { maintenanceResource } from "@/resources/maintenance.resource";
import { MaintenanceShow } from "@/pages/maintenance/show";
import { NotificationList } from "@/pages/notifications/list";
import { notificationsResource } from "@/resources/notifications.resource";
import { NotificationShow } from "@/pages/notifications/show";
import { PaymentCreate } from "@/pages/payments/create";
import { PaymentEdit } from "@/pages/payments/edit";
import { PaymentList } from "@/pages/payments/list";
import { paymentsResource } from "@/resources/payments.resource";
import { PaymentShow } from "@/pages/payments/show";
import { ProductList } from "@/pages/products/list";
import { productsResource } from "@/resources/products.resource";
import { ProductShow } from "@/pages/products/show";
import { TerminalCreate } from "@/pages/terminals/create";
import { TerminalEdit } from "@/pages/terminals/edit";
import { TerminalList } from "@/pages/terminals/list";
import { terminalsResource } from "@/resources/terminals.resource";
import { TerminalShow } from "@/pages/terminals/show";
import { TripCreate } from "@/pages/trips/create";
import { TripEdit } from "@/pages/trips/edit";
import { TripList } from "@/pages/trips/list";
import { tripsResource } from "@/resources/trips.resource";
import { TripShow } from "@/pages/trips/show";
import { TruckCreate } from "@/pages/trucks/create";
import { TruckEdit } from "@/pages/trucks/edit";
import { TruckList } from "@/pages/trucks/list";
import { trucksResource } from "@/resources/trucks.resource";
import { TruckShow } from "@/pages/trucks/show";
import { driversResource } from "@/resources/drivers.resource";

interface CrudPageRoutes {
  create: string;
  edit: string;
  list: string;
  show: string;
}

interface CrudPageComponents {
  /** Đối tượng chỉ xem thì không có trang tạo và trang sửa. */
  Create?: ComponentType;
  Edit?: ComponentType;
  List: ComponentType;
  Show: ComponentType;
}

export interface ResourcePageRoute {
  action: "create" | "edit" | "list" | "show" | "DRIVER_PAYROLL_PROFILE_VIEW" | "ATTENDANCE_VIEW";
  component: ComponentType;
  path: string;
  resource: string;
}

const createResourcePageRoutes = (
  resourceRoutes: CrudPageRoutes,
  { Create, Edit, List, Show }: CrudPageComponents,
): ResourcePageRoute[] => {
  const resource = resourceRoutes.list.split("/").filter(Boolean)[0] ?? "";
  return [
    { action: "list", component: List, path: resourceRoutes.list, resource },
    ...(Create ? [{ action: "create" as const, component: Create, path: resourceRoutes.create, resource }] : []),
    ...(Edit ? [{ action: "edit" as const, component: Edit, path: resourceRoutes.edit, resource }] : []),
    { action: "show", component: Show, path: resourceRoutes.show, resource },
  ];
};

export const appResources: IResourceItem[] = [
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
    List: MaintenanceList, Show: MaintenanceShow,
  }),
  ...createResourcePageRoutes(routes.resources.hosEld, {
    List: HosEldList, Show: HosEldShow,
  }),
  ...createResourcePageRoutes(routes.resources.accidents, {
    List: AccidentList, Show: AccidentShow,
  }),
  ...createResourcePageRoutes(routes.resources.dvir, {
    List: DvirList, Show: DvirShow,
  }),
  ...createResourcePageRoutes(routes.resources.documents, {
    List: DocumentList, Show: DocumentShow,
  }),
  ...createResourcePageRoutes(routes.resources.notifications, {
    List: NotificationList, Show: NotificationShow,
  }),
  ...createResourcePageRoutes(routes.resources.terminals, {
    Create: TerminalCreate, Edit: TerminalEdit, List: TerminalList, Show: TerminalShow,
  }),
  ...createResourcePageRoutes(routes.resources.containers, {
    List: ContainerList, Show: ContainerShow,
  }),
  ...createResourcePageRoutes(routes.resources.loadBoard, {
    List: LoadBoardList, Show: LoadBoardShow,
  }),
  ...createResourcePageRoutes(routes.resources.products, {
    List: ProductList, Show: ProductShow,
  }),
];

export { DriverPayPolicyList } from "@/pages/settlements/DriverPayPolicyList";
export { DriverPayPolicyShow } from "@/pages/settlements/DriverPayPolicyShow";
export { SettlementList } from "@/pages/settlements/SettlementList";

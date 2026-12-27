/** Việc đang làm với một mục trong hồ sơ tài xế. */
import type { DriverSectionKey } from "@/constants/driverRecords";
import type { DriverRecordRow } from "@/utils/drivers/driverRecordValues";

export interface DriverRecordAction {
  kind: "create" | "deactivate" | "edit" | "sensitive" | "view";
  record?: DriverRecordRow;
  section: DriverSectionKey;
}

export type OpenRecordAction = (action: DriverRecordAction) => void;

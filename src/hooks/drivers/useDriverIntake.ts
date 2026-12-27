/**
 * Lưu một tài xế mới: tạo tài xế trước, rồi gửi từng nhóm hồ sơ. Backend chưa có lệnh lưu cả hồ
 * sơ một lần, nên nhóm nào lỗi thì ghi lại nhóm đó; lần lưu sau chỉ gửi tiếp phần chưa xong.
 */
import { useCreate, type BaseRecord } from "@refinedev/core";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import { buildResourceMutation } from "@/lib/crud/resourceMutation";
import type { ApiError } from "@/types/api.types";
import {
  driverBody,
  groupBody,
  INTAKE_SECTIONS,
  isGroupFilled,
  type DriverIntakeValues,
  type IntakeSection,
} from "@/utils/drivers/driverIntake";

export type IntakeStep = IntakeSection | "driver" | "operational-status";

export interface IntakeFailure {
  error: ApiError;
  step: IntakeStep;
}

interface IntakeProgress {
  driverId?: string;
  failures: readonly IntakeFailure[];
  saved: readonly IntakeStep[];
}

const saveGroup = (driverId: string, section: IntakeSection, body: Record<string, unknown>): Promise<unknown> =>
  section === "profile"
    ? driverProfileApi.saveProfile(driverId, body as never)
    : driverProfileApi.createRecord(driverId, section, body as never);

export const useDriverIntake = (canViewHr: boolean) => {
  const client = useQueryClient();
  const { mutateAsync: createDriver } = useCreate<BaseRecord, ApiError, Record<string, unknown>>();
  const [progress, setProgress] = useState<IntakeProgress>({ failures: [], saved: [] });
  const [isSaving, setIsSaving] = useState(false);

  /** `isReady`: đủ giấy tờ, ghi tình trạng Sẵn sàng; chưa đủ thì ghi Hết ca. */
  const save = async (values: DriverIntakeValues, isReady: boolean): Promise<IntakeProgress> => {
    let { driverId } = progress;
    const saved = [...progress.saved];
    const failures: IntakeFailure[] = [];
    const run = async (step: IntakeStep, send: () => Promise<unknown>) => {
      if (saved.includes(step)) return;
      try {
        await send();
        saved.push(step);
      } catch (error) {
        failures.push({ error: error as ApiError, step });
      }
    };

    setIsSaving(true);
    await run("driver", async () => {
      const { data } = await createDriver({
        errorNotification: false,
        resource: "drivers",
        successNotification: false,
        values: buildResourceMutation("drivers", driverBody(values)),
      });
      driverId = String(data.id);
    });
    if (driverId) {
      const id = driverId;
      for (const section of INTAKE_SECTIONS) {
        const isHr = section === "contracts" || section === "bank-accounts";
        const group = values.groups?.[section];
        if (group && isGroupFilled(group) && (canViewHr || !isHr)) {
          await run(section, () => saveGroup(id, section, groupBody(section, group)));
        }
      }
      // Còn nhóm lỗi thì chưa ghi Sẵn sàng.
      if (failures.length === 0) {
        await run("operational-status", () =>
          driverProfileApi.saveOperationalStatus(id, {
            availability: isReady ? "AVAILABLE" : "OFF_DUTY",
            defaultVehicleId: values.defaultVehicleId,
          } as never));
      }
      void client.invalidateQueries({ queryKey: ["drivers"] });
    }
    const next = { driverId, failures, saved };
    setProgress(next);
    setIsSaving(false);
    return next;
  };

  return { ...progress, isSaving, save };
};

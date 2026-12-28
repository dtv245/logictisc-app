import { useContext } from "react";

import type { ScreenFlag } from "@/config/featureFlags";
import { RuntimeConfigContext } from "@/config/runtimeConfigContext";

/** Chỉ `true` khi runtime config bật rõ ràng; chưa có config thì coi là tắt. */
export const useFeatureFlag = (flag: ScreenFlag): boolean =>
  useContext(RuntimeConfigContext)?.featureFlags[flag] === true;

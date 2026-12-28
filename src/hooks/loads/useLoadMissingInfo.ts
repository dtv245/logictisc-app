/** Bổ sung thông tin thiếu của một đơn ngay tại chỗ: lưu vào đơn rồi nhờ backend kiểm tra lại. */
import { useUpdate } from "@refinedev/core";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useAiFeatures } from "@/hooks/ai/useAiFeatures";
import { useLoadAiGaps } from "@/hooks/ai/useLoadAiGaps";
import { createApiErrorNotification } from "@/lib/apiErrorNotification";
import { buildResourceMutation } from "@/lib/crud/resourceMutation";
import type { ApiError } from "@/types/api.types";
import { resourceMutationContracts } from "@/types/handoff.generated";
import type { Load } from "@/types/loads/load.types";
import { hasBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { loadNextStep } from "@/utils/loads/loadListRow";
import { missingInfoCards } from "@/utils/loads/loadMissingInfo";
import { toLoadApiUnits } from "@/utils/loads/loadUnits";

/** Lệnh sửa gửi lại cả đơn, nên đơn còn trống một trường bắt buộc thì phải sửa ở form đầy đủ. */
const isResendable = (load: Load) =>
  resourceMutationContracts.loads.requiredUpdate.every(
    (name) => name === "expectedVersion" || (load as unknown as Record<string, unknown>)[name] != null,
  );

const isFilled = (value: unknown) => value !== undefined && value !== null && value !== "";

/** Chỉ đơn chưa có xe mới cần bổ sung; đơn đã chạy hoặc đã đóng thì danh sách rỗng. */
export const useLoadMissingInfo = (load: Load | undefined) => {
  const { t } = useTranslation();
  const { enabled: isAiEnabled } = useAiFeatures();
  const isWaiting = load !== undefined && ["dispatch", "complete"].includes(loadNextStep(load, false) ?? "");
  const isChecked = isWaiting && isAiEnabled;
  const gaps = useLoadAiGaps({ loadId: load?.id ?? "", enabled: isChecked });
  const { mutateAsync: updateLoad, isLoading: isSaving } = useUpdate<Load, ApiError>();

  const cards = useMemo(
    () => (load && isWaiting ? missingInfoCards(load, gaps.activeGaps) : []),
    [gaps.activeGaps, isWaiting, load],
  );

  /** Lưu các ô đã nhập; ô để trống thì giữ nguyên như trong đơn. */
  const save = async (values: Record<string, unknown>) => {
    if (!load) return;
    const filled = Object.fromEntries(Object.entries(values).filter(([, value]) => isFilled(value)));
    const record = load as unknown as Record<string, unknown>;
    await updateLoad({
      resource: "loads",
      id: load.id,
      values: buildResourceMutation("loads", toLoadApiUnits(filled, record), record),
      errorNotification: (error) => {
        if (hasBackendFieldErrors(error)) return false;
        return createApiErrorNotification(error, t, { operation: "update", resourceLabel: t("resources.loads") });
      },
    });
    // Backend cũng tự kiểm tra sau ít giây, nên lượt hỏi này lỗi thì đơn vẫn đã lưu xong.
    if (isChecked) await gaps.checkGaps().catch(() => gaps.refetch());
  };

  return {
    canSaveInline: load !== undefined && isResendable(load),
    cards,
    confirmProposed: (gapId: string) => gaps.answerGap({ gapId, payload: { confirmProposed: true } }),
    dismiss: (gapId: string, reason: string) => gaps.dismissGap({ gapId, reason }),
    isBusy: isSaving || gaps.isChecking || gaps.isAnswering || gaps.isDismissing,
    isSaving: isSaving || gaps.isChecking,
    save,
  };
};

export type LoadMissingInfoState = ReturnType<typeof useLoadMissingInfo>;

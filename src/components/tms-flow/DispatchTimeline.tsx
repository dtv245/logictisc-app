import { Alert, Button, Spin } from "antd";
import { RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";

import { TmsTimeline } from "@/components/tms-flow/TmsTimeline";
import type { useTmsTimeline } from "@/hooks/tms-flow/useTmsQueries";
import { describeTmsError } from "@/utils/tms-flow/presentation";

interface DispatchTimelineProps {
  loadId: string | undefined;
  timeline: ReturnType<typeof useTmsTimeline>;
  limit: number;
  collapsible?: boolean;
}

/** Dòng thời gian của lô đang chọn, kèm trạng thái chưa chọn, đang tải và lỗi. */
export const DispatchTimeline = ({
  loadId,
  timeline,
  limit,
  collapsible = false,
}: DispatchTimelineProps) => {
  const { t } = useTranslation();

  // isInitialLoading, not isLoading: TanStack v4 keeps a disabled query (no load
  // id) "loading" forever, which spun without ever calling the API.
  return !loadId ? (
    <p className="tms-empty">{t("tmsDispatch.timeline.noLoad")}</p>
  ) : timeline.isInitialLoading ? (
    <Spin size="small" />
  ) : timeline.error ? (
    <Alert
      action={
        <Button
          icon={<RefreshCw size={14} aria-hidden="true" />}
          onClick={() => void timeline.refetch()}
          size="small"
        >
          Thử lại
        </Button>
      }
      description={describeTmsError(timeline.error)}
      message={t("tmsDispatch.timeline.loadError")}
      showIcon
      type="warning"
    />
  ) : (
    <TmsTimeline
      events={timeline.data?.events ?? []}
      limit={limit}
      collapsible={collapsible}
    />
  );
};

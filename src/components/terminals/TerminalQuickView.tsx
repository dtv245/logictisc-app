/** Ngăn xem nhanh một kho bãi. */
import { useCan } from "@refinedev/core";
import { Alert, Flex } from "antd";
import { useTranslation } from "react-i18next";

import { ResourceDeleteButton } from "@/components/crud/ResourceDeleteButton";
import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { TerminalInfo } from "@/components/terminals/TerminalInfo";
import { AsyncStateView } from "@/components/ui/AsyncState";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { StatusTag } from "@/components/ui/StatusTag";
import { recordPath, routes } from "@/constants/routes";
import { useQuickViewRecord } from "@/hooks/crud/useQuickViewRecord";
import type { Terminal } from "@/types/terminals/terminal.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { resolveAsyncState } from "@/utils/http/asyncStateModel";
import { hasCoordinates, terminalTypeLabel } from "@/utils/terminals/terminalDisplay";

interface TerminalQuickViewProps {
  /** Kho bãi đang xem; bỏ trống là ngăn đóng. */
  id?: string;
  onClose: () => void;
}

export const TerminalQuickView = ({ id, onClose }: TerminalQuickViewProps) => {
  const { t } = useTranslation();
  const { isForbidden, query, record: terminal, shownId } = useQuickViewRecord<Terminal>("terminals", id);
  const capabilities = getResourceCapabilities("terminals");
  const canEdit = useCan({ action: "edit", resource: "terminals" }).data?.can === true && capabilities.edit;

  return (
    <QuickViewDrawer
      footer={
        terminal && shownId ? (
          <>
            {capabilities.delete ? (
              <ResourceDeleteButton
                icon={null}
                onSuccess={onClose}
                record={terminal}
                resource="terminals"
                style={{ marginInlineEnd: "auto" }}
              />
            ) : null}
            <LinkButton to={recordPath(routes.resources.terminals.show, shownId)}>{t("terminals.open")}</LinkButton>
            {canEdit ? (
              <LinkButton to={recordPath(routes.resources.terminals.edit, shownId)} type="primary">{t("terminals.edit")}</LinkButton>
            ) : null}
          </>
        ) : null
      }
      onClose={onClose}
      open={Boolean(id)}
      tag={terminal ? <StatusTag label={terminalTypeLabel(terminal.type, t)} tone="processing" /> : null}
      title={terminal ? terminal.name : t("terminals.info.title")}
    >
      {isForbidden ? (
        <ForbiddenState />
      ) : (
        <AsyncStateView
          errorDescription={query.error ? apiErrorText(query.error, t, t("crud.loadError")) : undefined}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
          state={resolveAsyncState<Terminal>({
            data: terminal,
            error: query.error,
            isEmpty: () => false,
            isLoading: query.isLoading,
          })}
        >
          {(loaded) => (
            <Flex gap={24} vertical>
              {hasCoordinates(loaded) ? null : <Alert message={t("terminals.noCoordinatesHint")} showIcon type="warning" />}
              <TerminalInfo terminal={loaded} />
            </Flex>
          )}
        </AsyncStateView>
      )}
    </QuickViewDrawer>
  );
};

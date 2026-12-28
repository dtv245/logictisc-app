/** Xem nhanh một bản ghi của trang danh sách: tự tải theo id và có nút mở trang đầy đủ. */
import { ShowButton } from "@refinedev/antd";
import type { BaseRecord } from "@refinedev/core";
import { Button } from "antd";
import { useTranslation } from "react-i18next";

import { ResourceDetailView } from "@/components/crud/ResourceDetailView";
import { AsyncStateView } from "@/components/ui/AsyncState";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { StatusTag } from "@/components/ui/StatusTag";
import { useQuickViewRecord } from "@/hooks/crud/useQuickViewRecord";
import { ApiHttpError } from "@/lib/httpError";
import type { ResourceFormDefinition } from "@/types/crud/resourceForm.types";
import { resolveAsyncState } from "@/utils/http/asyncStateModel";
import { resolveApiErrorMessage } from "@/utils/http/errorMessages";
import { statusTone } from "@/utils/status/statusTone";

interface ResourceQuickViewProps {
  definition?: ResourceFormDefinition;
  /** Bản ghi đang xem; bỏ trống là ngăn đóng. */
  id?: string;
  isEditable: (record: BaseRecord) => boolean;
  onClose: () => void;
  onEdit: (id: string) => void;
  resource: string;
  statusLabelOf: (status: string) => string;
}

export const ResourceQuickView = ({
  definition,
  id,
  isEditable,
  onClose,
  onEdit,
  resource,
  statusLabelOf,
}: ResourceQuickViewProps) => {
  const { t } = useTranslation();
  const { isForbidden, query, record, shownId } = useQuickViewRecord(resource, id);
  const { error } = query;
  const name = record?.number ?? record?.name;

  return (
    <QuickViewDrawer
      footer={
        record && shownId ? (
          <>
            {isEditable(record) ? (
              <Button onClick={() => onEdit(shownId)}>{t("actions.edit")}</Button>
            ) : null}
            <ShowButton icon={null} recordItemId={shownId} resource={resource} type="primary">
              {t("crud.openFullPage")}
            </ShowButton>
          </>
        ) : null
      }
      onClose={onClose}
      open={Boolean(id)}
      tag={
        record?.status ? (
          <StatusTag
            label={statusLabelOf(String(record.status))}
            tone={statusTone(record.status, resource)}
          />
        ) : null
      }
      title={name ? String(name) : t("crud.viewTitle", { resource: t(`resources.${resource}`) })}
    >
      {isForbidden ? (
        <ForbiddenState />
      ) : (
        <AsyncStateView
          errorDescription={
            error instanceof ApiHttpError
              ? resolveApiErrorMessage(error.code, error.params, error.message, t)
              : undefined
          }
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
          state={resolveAsyncState<BaseRecord>({
            data: record,
            error,
            isEmpty: () => false,
            isLoading: query.isLoading,
          })}
        >
          {(loaded) => (
            <ResourceDetailView
              definition={definition}
              record={loaded}
              resource={resource}
              statusLabelOf={statusLabelOf}
            />
          )}
        </AsyncStateView>
      )}
    </QuickViewDrawer>
  );
};

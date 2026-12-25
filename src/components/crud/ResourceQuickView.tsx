/** Xem nhanh một bản ghi của trang danh sách: tự tải theo id và có nút mở trang đầy đủ. */
import { ShowButton } from "@refinedev/antd";
import { useCan, useOne, type BaseRecord } from "@refinedev/core";
import { Button } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ResourceDetailView } from "@/components/crud/ResourceDetailView";
import { AsyncStateView } from "@/components/ui/AsyncState";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { StatusTag } from "@/components/ui/StatusTag";
import { ApiHttpError } from "@/lib/httpError";
import type { ApiError } from "@/types/api.types";
import type { ResourceFormDefinition } from "@/types/crud/resourceForm.types";
import { resolveAsyncState } from "@/utils/asyncStateModel";
import { resolveApiErrorMessage } from "@/utils/errorMessages";
import { statusTone } from "@/utils/statusTone";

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
  // Giữ id cuối để nội dung không biến mất khi ngăn đang trượt đóng.
  const [shownId, setShownId] = useState(id);
  if (id && id !== shownId) setShownId(id);

  const { data: showPermission } = useCan({
    action: "show",
    resource,
    queryOptions: { enabled: Boolean(id) },
  });
  const canShow = showPermission?.can === true;
  const query = useOne<BaseRecord, ApiError>({
    id: shownId ?? "",
    queryOptions: { enabled: Boolean(id) && canShow },
    resource,
  });

  const { error } = query;
  const isForbidden =
    showPermission?.can === false || (error instanceof ApiHttpError && error.statusCode === 403);
  const record = isForbidden ? undefined : query.data?.data;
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

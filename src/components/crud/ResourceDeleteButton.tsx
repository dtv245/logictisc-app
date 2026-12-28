/** Nút xóa một bản ghi: hỏi lại trước khi xóa và báo kết quả theo ngôn ngữ đang dùng. */
import { DeleteButton, type DeleteButtonProps } from "@refinedev/antd";
import type { BaseRecord } from "@refinedev/core";
import { Modal } from "antd";
import { useTranslation } from "react-i18next";

import { createApiErrorNotification } from "@/lib/apiErrorNotification";
import { getRecordDisplayName } from "@/utils/crud/recordName";

interface ResourceDeleteButtonProps extends Omit<DeleteButtonProps, "recordItemId" | "resource"> {
  record: BaseRecord;
  resource: string;
}

export const ResourceDeleteButton = ({ children, record, resource, ...props }: ResourceDeleteButtonProps) => {
  const { t } = useTranslation();
  const recordName = getRecordDisplayName(record);
  const resourceLabel = t(`resources.${resource}`);
  const key = `delete-${resource}-${record.id}`;

  return (
    <DeleteButton
      {...props}
      recordItemId={record.id}
      resource={resource}
      mutationMode="pessimistic"
      confirmTitle={
        recordName
          ? t("crud.deleteConfirm", { record: recordName })
          : t("crud.deleteConfirmGeneric")
      }
      confirmOkText={t("actions.confirm")}
      confirmCancelText={t("actions.cancel")}
      successNotification={() => ({
        key,
        message: t("notifications.deleteSuccess", { resource: resourceLabel }),
        description: t("notifications.success"),
        type: "success",
      })}
      errorNotification={(error) => {
        const err = error as { code?: string; statusCode?: number } | undefined;
        if (err?.code === "TERMINAL_IN_USE" || (resource === "terminals" && err?.statusCode === 409)) {
          Modal.error({
            title: t("notifications.apiTitles.delete", "Xóa thất bại"),
            content: t("notifications.apiCodes.TERMINAL_IN_USE", "Không thể xóa Terminal này do đang được liên kết với đơn hàng hoặc container."),
          });
        }
        return createApiErrorNotification(error, t, { key, operation: "delete", resourceLabel });
      }}
    >
      {children ?? t("actions.delete")}
    </DeleteButton>
  );
};

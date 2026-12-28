import { Button, Descriptions, List, Modal, Space } from "antd";
import { useTranslation } from "react-i18next";

import type { LarkRun } from "@/hooks/lark/useLarkSettings";
import type { LarkConflict } from "@/types/lark/larkSettings.types";

interface LarkConflictsModalProps {
  /** Rỗng thì hộp đóng, nên chọn xong dòng cuối là hộp tự đóng. */
  conflicts: readonly LarkConflict[];
  isBusy: boolean;
  onClose: () => void;
  run: LarkRun;
}

/** Dòng bị sửa ở cả hai nơi: người chọn giữ bản nào, app không tự ghi đè. */
export const LarkConflictsModal = ({ conflicts, isBusy, onClose, run }: LarkConflictsModalProps) => {
  const { t } = useTranslation();
  const text = (key: string, values?: Record<string, unknown>) => t(`larkSettings.conflicts.${key}`, values);

  return (
    <Modal destroyOnHidden footer={null} onCancel={onClose} open={conflicts.length > 0} title={text("title")}>
      <p>{text("description")}</p>
      <List
        dataSource={[...conflicts]}
        renderItem={({ appValue, field, id, larkValue, record }) => (
          <List.Item>
            <Space direction="vertical" size={12} style={{ width: "100%" }}>
              <Descriptions
                className="resource-detail-view"
                column={1}
                items={[
                  { children: appValue, key: "app", label: text("inApp") },
                  { children: larkValue, key: "lark", label: text("inLark") },
                ]}
                size="small"
                title={`${record}, ${field}`}
              />
              <Space wrap>
                {(["app", "lark"] as const).map((keep) => (
                  <Button
                    disabled={isBusy}
                    key={keep}
                    onClick={() => void run((source) => source.resolveConflict(id, keep), text("done"))}
                  >
                    {text(keep === "app" ? "keepApp" : "keepLark")}
                  </Button>
                ))}
              </Space>
            </Space>
          </List.Item>
        )}
        rowKey="id"
      />
    </Modal>
  );
};

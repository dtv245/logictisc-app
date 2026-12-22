import {
  Alert,
  App,
  Button,
  Checkbox,
  Form,
  Input,
  List,
  Modal,
  Space,
  Spin,
  Tag,
  Typography,
} from "antd";
import { EditOutlined, ReloadOutlined } from "@ant-design/icons";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import type { AiGap } from "@/types/ai/ai.types";
import { routes } from "@/constants/routes";
import { useLoadAiGaps } from "@/hooks/ai/useLoadAiGaps";
import { ApiHttpError } from "@/lib/httpError";
import { resolveApiErrorMessage } from "@/utils/errorMessages";

const { Text } = Typography;

const DISMISS_REASON_MAX = 1000;

export interface LoadAiGapPanelProps {
  loadId: string;
  /** Bản gọn cho bảng điều phối: không có khung viền, khoảng cách nhỏ hơn. */
  compact?: boolean;
}

interface StillViolated {
  gapId: string;
  message: string;
}

type ModalState =
  | { kind: "answer"; gap: AiGap }
  | { kind: "dismiss"; gap: AiGap }
  | null;

const isBlocking = (gap: AiGap) => gap.severity === "BLOCKING";

export const LoadAiGapPanel = ({ loadId, compact = false }: LoadAiGapPanelProps) => {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const gaps = useLoadAiGaps({ loadId });
  const [modal, setModal] = useState<ModalState>(null);
  const [stillViolated, setStillViolated] = useState<StillViolated | null>(null);
  const [answerForm] = Form.useForm<{ value?: string; confirmProposed?: boolean; notes?: string }>();
  const [dismissForm] = Form.useForm<{ reason: string }>();

  const describeError = (error: unknown): string => {
    if (error instanceof ApiHttpError) {
      return resolveApiErrorMessage(error.code ?? "", error.params, error.message, t);
    }
    return t("aiGaps.errors.generic");
  };

  const ruleLabel = (code: string) =>
    i18n.exists(`aiGaps.rules.${code}`) ? t(`aiGaps.rules.${code}`) : code;
  const fieldLabel = (field: string | null) => {
    if (!field) return null;
    return i18n.exists(`aiGaps.fields.${field}`) ? t(`aiGaps.fields.${field}`) : field;
  };

  // Modal dùng destroyOnHidden + preserve={false}, nên đóng modal là đủ để xoá dữ liệu nhập.
  const closeModal = () => setModal(null);

  const handleCheck = async () => {
    try {
      const result = await gaps.checkGaps();
      setStillViolated(null);
      message.success(t("aiGaps.checkDone", {
        resolved: result.autoResolvedCount,
        found: result.totalGapsFound,
      }));
    } catch (error) {
      message.error(describeError(error));
    }
  };

  const handleAnswer = async (gap: AiGap) => {
    const values = await answerForm.validateFields();
    try {
      await gaps.answerGap({
        gapId: gap.id,
        payload: {
          value: values.value,
          confirmProposed: Boolean(values.confirmProposed),
          notes: values.notes,
        },
      });
      setStillViolated(null);
      closeModal();
      message.success(t("aiGaps.answered"));
    } catch (error) {
      if (error instanceof ApiHttpError && error.code === "GAP_STILL_VIOLATED") {
        // Giữ nguyên câu tiếng Việt backend trả về: nó nêu đúng luật và trường còn vi phạm.
        setStillViolated({
          gapId: gap.id,
          message: error.message && error.message !== error.code ? error.message : describeError(error),
        });
        closeModal();
        return;
      }
      message.error(describeError(error));
    }
  };

  const handleDismiss = async (gap: AiGap) => {
    const values = await dismissForm.validateFields();
    try {
      await gaps.dismissGap({ gapId: gap.id, reason: values.reason.trim() });
      if (stillViolated?.gapId === gap.id) setStillViolated(null);
      closeModal();
      message.success(t("aiGaps.dismissed"));
    } catch (error) {
      message.error(describeError(error));
    }
  };

  const editLoadPath = routes.resources.loads.edit.replace(":id", encodeURIComponent(loadId));

  const renderStillViolated = (gap: AiGap) => {
    if (stillViolated?.gapId !== gap.id) return null;
    return (
      <Alert
        type="error"
        showIcon
        closable
        onClose={() => setStillViolated(null)}
        style={{ marginTop: 8 }}
        message={stillViolated.message}
        description={
          <Space direction="vertical" size={4}>
            <Text>
              {isBlocking(gap) ? t("aiGaps.stillViolated.hintBlocking") : t("aiGaps.stillViolated.hintWarning")}
            </Text>
            <Text type="secondary">{t("aiGaps.autoRecheckHint")}</Text>
            <Space wrap>
              <Link to={editLoadPath}>
                <Button size="small" icon={<EditOutlined />}>
                  {t("aiGaps.actions.editLoad")}
                </Button>
              </Link>
              {!isBlocking(gap) ? (
                <Button size="small" onClick={() => setModal({ kind: "dismiss", gap })}>
                  {t("aiGaps.actions.dismiss")}
                </Button>
              ) : null}
            </Space>
          </Space>
        }
        data-testid="ai-gap-still-violated"
      />
    );
  };

  const header = (
    <Space style={{ width: "100%", justifyContent: "space-between" }} wrap>
      <Space wrap>
        <Text strong>{t("aiGaps.title")}</Text>
        {gaps.summary ? (
          <>
            {gaps.summary.blockingCount > 0 ? (
              <Tag color="red">{t("aiGaps.blockingCount", { count: gaps.summary.blockingCount })}</Tag>
            ) : null}
            {gaps.summary.warningCount > 0 ? (
              <Tag color="gold">{t("aiGaps.warningCount", { count: gaps.summary.warningCount })}</Tag>
            ) : null}
          </>
        ) : null}
      </Space>
      <Button
        size="small"
        icon={<ReloadOutlined />}
        loading={gaps.isChecking}
        onClick={() => void handleCheck()}
        data-testid="ai-gap-check-btn"
      >
        {t("aiGaps.actions.check")}
      </Button>
    </Space>
  );

  let body: ReactNode;
  if (gaps.isLoading) {
    body = <Spin size="small" />;
  } else if (gaps.isError) {
    body = (
      <Alert
        type="warning"
        showIcon
        message={t("aiGaps.loadError")}
        description={describeError(gaps.error)}
        action={
          <Button size="small" onClick={() => void gaps.refetch()}>
            {t("actions.retry")}
          </Button>
        }
      />
    );
  } else if (gaps.activeGaps.length === 0) {
    body = <Text type="secondary">{t("aiGaps.empty")}</Text>;
  } else {
    body = (
      <List
        size="small"
        dataSource={gaps.activeGaps}
        rowKey="id"
        renderItem={(gap) => {
          const field = fieldLabel(gap.fieldName);
          return (
            <List.Item data-testid={`ai-gap-${gap.ruleCode}`}>
              <Space direction="vertical" size={2} style={{ width: "100%" }}>
                <Space wrap size={4}>
                  <Tag color={isBlocking(gap) ? "red" : "gold"}>
                    {isBlocking(gap) ? t("aiGaps.severity.BLOCKING") : t("aiGaps.severity.WARNING")}
                  </Tag>
                  <Text strong>{ruleLabel(gap.ruleCode)}</Text>
                  {gap.status === "NEEDS_HUMAN" ? <Tag>{t("aiGaps.needsHuman")}</Tag> : null}
                </Space>
                {field ? (
                  <Text type="secondary">
                    {t("aiGaps.fieldLabel")}: <Text code>{field}</Text>
                    {" · "}
                    {t("aiGaps.ruleLabel")}: <Text code>{gap.ruleCode}</Text>
                  </Text>
                ) : null}
                {gap.question ? <Text>{gap.question}</Text> : null}
                {gap.proposedValue ? (
                  <Text type="secondary">
                    {t("aiGaps.proposedValue")}: <Text strong>{gap.proposedValue}</Text>
                  </Text>
                ) : null}
                <Space wrap size={4} style={{ marginTop: 4 }}>
                  <Button
                    size="small"
                    type="primary"
                    ghost
                    onClick={() => setModal({ kind: "answer", gap })}
                  >
                    {t("aiGaps.actions.answer")}
                  </Button>
                  {isBlocking(gap) ? (
                    <Link to={editLoadPath}>
                      <Button size="small" icon={<EditOutlined />}>
                        {t("aiGaps.actions.editLoad")}
                      </Button>
                    </Link>
                  ) : (
                    <Button size="small" onClick={() => setModal({ kind: "dismiss", gap })}>
                      {t("aiGaps.actions.dismiss")}
                    </Button>
                  )}
                </Space>
                {renderStillViolated(gap)}
              </Space>
            </List.Item>
          );
        }}
      />
    );
  }

  return (
    <div
      data-testid="ai-gap-panel"
      style={compact ? undefined : { border: "1px solid #ffe58f", borderRadius: 8, padding: 12, background: "#fffbe6" }}
    >
      <Space direction="vertical" style={{ width: "100%" }} size={compact ? 4 : 8}>
        {header}
        {gaps.summary?.hasBlockingGaps ? <Text type="secondary">{t("aiGaps.blockedHint")}</Text> : null}
        {body}
        {gaps.activeGaps.length > 0 ? <Text type="secondary">{t("aiGaps.autoRecheckHint")}</Text> : null}
      </Space>

      <Modal
        open={modal?.kind === "answer"}
        title={t("aiGaps.answerModal.title")}
        okText={t("aiGaps.actions.answer")}
        cancelText={t("actions.cancel")}
        confirmLoading={gaps.isAnswering}
        onCancel={closeModal}
        onOk={() => modal?.kind === "answer" && void handleAnswer(modal.gap)}
        destroyOnHidden
      >
        {modal?.kind === "answer" ? (
          <Form form={answerForm} layout="vertical" preserve={false}>
            <Alert type="info" showIcon style={{ marginBottom: 12 }} message={t("aiGaps.answerModal.help")} />
            {modal.gap.question ? <p>{modal.gap.question}</p> : null}
            {modal.gap.proposedValue ? (
              <Form.Item name="confirmProposed" valuePropName="checked" initialValue>
                <Checkbox>{t("aiGaps.answerModal.confirmProposed", { value: modal.gap.proposedValue })}</Checkbox>
              </Form.Item>
            ) : null}
            <Form.Item name="value" label={t("aiGaps.answerModal.value")}>
              <Input maxLength={500} />
            </Form.Item>
            <Form.Item name="notes" label={t("aiGaps.answerModal.notes")}>
              <Input.TextArea rows={3} maxLength={1000} />
            </Form.Item>
          </Form>
        ) : null}
      </Modal>

      <Modal
        open={modal?.kind === "dismiss"}
        title={t("aiGaps.dismissModal.title")}
        okText={t("aiGaps.actions.dismiss")}
        cancelText={t("actions.cancel")}
        confirmLoading={gaps.isDismissing}
        onCancel={closeModal}
        onOk={() => modal?.kind === "dismiss" && void handleDismiss(modal.gap)}
        destroyOnHidden
      >
        {modal?.kind === "dismiss" ? (
          <Form form={dismissForm} layout="vertical" preserve={false}>
            <p>{ruleLabel(modal.gap.ruleCode)}</p>
            <Form.Item
              name="reason"
              label={t("aiGaps.dismissModal.reason")}
              rules={[
                { required: true, whitespace: true, message: t("aiGaps.dismissModal.reasonRequired") },
                { max: DISMISS_REASON_MAX },
              ]}
            >
              <Input.TextArea rows={3} maxLength={DISMISS_REASON_MAX} showCount />
            </Form.Item>
          </Form>
        ) : null}
      </Modal>
    </div>
  );
};

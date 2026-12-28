/** Trang một kho bãi: thông tin, vị trí trên bản đồ và container đang nằm tại đó. */
import { EditOutlined } from "@ant-design/icons";
import { useCan, useShow } from "@refinedev/core";
import { Alert, Card, Col, Row, Skeleton } from "antd";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { TerminalsMap } from "@/components/map/TerminalsMap";
import { TerminalContainers } from "@/components/terminals/TerminalContainers";
import { TerminalInfo } from "@/components/terminals/TerminalInfo";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusTag } from "@/components/ui/StatusTag";
import { findNavTrail } from "@/config/navigation";
import { recordPath, routes } from "@/constants/routes";
import { ApiHttpError } from "@/lib/httpError";
import type { ApiError } from "@/types/api.types";
import type { Terminal } from "@/types/terminals/terminal.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { hasCoordinates, terminalTypeLabel } from "@/utils/terminals/terminalDisplay";

const MAP_HEIGHT = 300;

export const TerminalShow = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { queryResult } = useShow<Terminal, ApiError>({ resource: "terminals" });
  const { error } = queryResult;
  const terminal = queryResult.data?.data;
  const canEdit = useCan({ action: "edit", resource: "terminals" }).data?.can === true && getResourceCapabilities("terminals").edit;

  if (error instanceof ApiHttpError && error.statusCode === 403) return <ForbiddenState />;
  if (queryResult.isError) {
    return (
      <QueryErrorState
        description={apiErrorText(error, t, t("crud.loadError"))}
        onRetry={() => void queryResult.refetch()}
        retrying={queryResult.isFetching}
      />
    );
  }
  if (!terminal) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  }

  const { edit, list } = routes.resources.terminals;
  const trail = (findNavTrail("terminals") ?? []).map((key) => t(key));
  return (
    <main className="resource-list-page" data-testid="terminal-show-page">
      <PageHeader
        breadcrumb={[...trail.slice(0, -1), <Link key="list" to={list}>{trail.at(-1)}</Link>, terminal.name]}
        extra={
          canEdit ? (
            <LinkButton icon={<EditOutlined />} to={recordPath(edit, terminal.id)} type="primary">{t("terminals.edit")}</LinkButton>
          ) : null
        }
        onBack={() => navigate(list)}
        showTitle
        tag={<StatusTag label={terminalTypeLabel(terminal.type, t)} tone="processing" />}
        title={terminal.name}
      />
      {hasCoordinates(terminal) ? null : <Alert message={t("terminals.noCoordinatesHint")} showIcon type="warning" />}
      <Row gutter={[16, 16]}>
        <Col lg={12} xs={24}>
          <Card style={{ height: "100%" }} title={t("terminals.info.title")}>
            <TerminalInfo terminal={terminal} />
          </Card>
        </Col>
        <Col lg={12} xs={24}>
          <Card styles={{ body: { padding: 0 } }} title={t("terminals.map.title")}>
            <TerminalsMap height={MAP_HEIGHT} terminals={[terminal]} />
          </Card>
        </Col>
      </Row>
      <TerminalContainers terminalId={terminal.id} />
    </main>
  );
};
